import jwt from "jsonwebtoken";
import Car from "../models/Car.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import {
  findOrCreateDemoAdmin,
  ensureDemoAdminData,
} from "../configs/demoAdmin.js";

const maskEmail = (email) => {
  if (!email || typeof email !== "string" || !email.includes("@")) return "";
  const [local, domain] = email.split("@");
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
};

const sanitizePersonForDemo = (person, isDemoItem) => {
  if (!person) return person;
  if (isDemoItem || person.isDemo) return person;
  return {
    ...person,
    email: maskEmail(person.email),
  };
};

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (
      email !== process.env.ADMIN_EMAIL ||
      password !== process.env.ADMIN_PASSWORD
    ) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign({ isAdmin: true }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });
    return res.json({
      success: true,
      token,
      admin: {
        name: "Admin",
        email: process.env.ADMIN_EMAIL,
        role: "admin",
        isDemo: false,
      },
    });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

export const demoAdminLogin = async (req, res) => {
  try {
    if (process.env.ENABLE_DEMO_ADMIN !== "true") {
      return res.status(403).json({
        success: false,
        message: "Demo Admin mode is currently disabled.",
      });
    }

    const demoAdmin = await findOrCreateDemoAdmin();

    // Ensure realistic non-sensitive demo records exist if empty (never overwrites real data)
    try {
      await ensureDemoAdminData();
    } catch (seedErr) {
      console.error("Demo seed check skipped:", seedErr.message);
    }

    const token = jwt.sign(
      {
        isAdmin: true,
        isDemo: true,
        userId: demoAdmin._id.toString(),
        email: demoAdmin.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    return res.json({
      success: true,
      token,
      admin: {
        name: demoAdmin.name,
        email: demoAdmin.email,
        role: "admin",
        isDemo: true,
      },
    });
  } catch (error) {
    console.error("Demo admin login failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to start Demo Admin session",
    });
  }
};

export const getAdminSession = async (req, res) => {
  return res.json({
    success: true,
    admin: {
      name: req.user?.name || "Admin",
      email: req.user?.email || "",
      role: req.user?.role || "admin",
      isDemo: Boolean(req.user?.isDemo),
    },
  });
};

export const adminLogout = async (req, res) => {
  return res.json({ success: true, message: "Signed out" });
};

export const getAdminOverview = async (req, res) => {
  try {
    const [
      totalCars,
      approvedCars,
      pendingCars,
      rejectedCars,
      totalUsers,
      totalOwners,
      bookings,
    ] = await Promise.all([
      Car.countDocuments(),
      Car.countDocuments({ isApproved: true }),
      Car.countDocuments({
        isApproved: false,
        rejectionReason: { $in: [null, ""] },
      }),
      Car.countDocuments({ rejectionReason: { $nin: [null, ""] } }),
      User.countDocuments({ role: { $in: ["user", "owner"] }, isDemo: { $ne: true } }),
      User.countDocuments({ role: "owner", isDemo: { $ne: true } }),
      Booking.find().select("status price"),
    ]);

    const confirmedRevenue = bookings
      .filter((b) => b.status === "confirmed")
      .reduce((sum, b) => sum + (Number(b.price) || 0), 0);

    return res.json({
      success: true,
      overview: {
        totalCars,
        approvedCars,
        pendingCars,
        rejectedCars,
        totalUsers,
        totalOwners,
        totalBookings: bookings.length,
        confirmedBookings: bookings.filter((b) => b.status === "confirmed").length,
        confirmedRevenue,
      },
    });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

export const listPendingCars = async (req, res) => {
  try {
    const cars = await Car.find({
      isApproved: false,
      rejectionReason: { $in: [null, ""] },
    })
      .populate("owner", "name email image isDemo")
      .sort({ createdAt: -1 })
      .lean();

    const safeCars = req.user?.isDemo
      ? cars.map((car) => ({
          ...car,
          owner: sanitizePersonForDemo(car.owner, car.isDemo),
          contact: car.isDemo
            ? car.contact
            : { phone: "Hidden in demo", address: car.location },
        }))
      : cars;

    res.json({ success: true, cars: safeCars });
  } catch (error) {
    console.error(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const listAllCars = async (req, res) => {
  try {
    const cars = await Car.find()
      .populate("owner", "name email isDemo")
      .sort({ createdAt: -1 })
      .lean();

    const safeCars = req.user?.isDemo
      ? cars.map((car) => ({
          ...car,
          owner: sanitizePersonForDemo(car.owner, car.isDemo),
          contact: car.isDemo
            ? car.contact
            : { phone: "Hidden in demo", address: car.location },
        }))
      : cars;

    res.json({ success: true, cars: safeCars });
  } catch (error) {
    console.error(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const listAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("car", "brand model year image location country pricePerDay")
      .populate("user", "name email isDemo")
      .populate("owner", "name email isDemo")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const safeBookings = req.user?.isDemo
      ? bookings.map((b) => ({
          ...b,
          user: sanitizePersonForDemo(b.user, false),
          owner: sanitizePersonForDemo(b.owner, false),
        }))
      : bookings;

    res.json({ success: true, bookings: safeBookings });
  } catch (error) {
    console.error(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const approveCar = async (req, res) => {
  try {
    const { carId } = req.body;
    const car = await Car.findById(carId);
    if (!car) return res.json({ success: false, message: "Car not found" });

    car.isApproved = true;
    car.approvedAt = new Date();
    car.rejectionReason = undefined;
    await car.save();

    res.json({ success: true, message: "Listing approved" });
  } catch (error) {
    console.error(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const rejectCar = async (req, res) => {
  try {
    const { carId, reason } = req.body;
    if (!reason?.trim()) {
      return res.json({ success: false, message: "Rejection reason required" });
    }

    const car = await Car.findById(carId);
    if (!car) return res.json({ success: false, message: "Car not found" });

    car.isApproved = false;
    car.rejectionReason = reason.trim();
    car.isAvailable = false;
    await car.save();

    res.json({ success: true, message: "Listing rejected" });
  } catch (error) {
    console.error(error.message);
    res.json({ success: false, message: error.message });
  }
};
