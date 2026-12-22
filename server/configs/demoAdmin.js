import crypto from "crypto";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import Car from "../models/Car.js";

export const DEMO_ADMIN_EMAIL =
  process.env.DEMO_ADMIN_EMAIL || "demo-admin@drivio.you";
export const DEMO_HOST_EMAIL = "demo-host@drivio.you";

const u = (id) =>
  `https://images.unsplash.com/photo-${id}?w=1280&q=80&auto=format&fit=crop`;

const DEMO_PENDING_CARS = [
  {
    brand: "Mercedes-Benz",
    model: "GLC",
    year: 2023,
    category: "SUV",
    seating_capacity: 5,
    fuel_type: "petrol",
    transmission: "Automatic",
    pricePerDay: 145,
    country: "Nigeria",
    location: "Lagos",
    contact: {
      phone: "+234 800 000 0101",
      address: "10 Demo Crescent, Victoria Island (Sample)",
    },
    description:
      "2023 Mercedes-Benz GLC 300 in showroom condition for executive trips around Lagos. Features panoramic roof, leather interior, Apple CarPlay, and full comprehensive rental coverage.",
    image: u("1606664515524-ed2f786a0bd6"),
    gallery: [
      u("1533473359331-0135ef1b58bf"),
      u("1605559424843-9e4c228bf1c2"),
      u("1606220838315-056192d5e927"),
    ],
    isAvailable: true,
    isApproved: false,
    isDemo: true,
    documents: {
      registration: "/demo-docs/sample-registration.svg",
      insurance: "/demo-docs/sample-insurance.svg",
    },
  },
  {
    brand: "Toyota",
    model: "Land Cruiser",
    year: 2022,
    category: "SUV",
    seating_capacity: 7,
    fuel_type: "Diesel",
    transmission: "Automatic",
    pricePerDay: 175,
    country: "Kenya",
    location: "Nairobi",
    contact: {
      phone: "+254 700 000 0202",
      address: "42 Demo Avenue, Westlands (Sample)",
    },
    description:
      "2022 Toyota Land Cruiser 7-seater SUV ready for city business or weekend highway travel out of Nairobi. Regularly serviced with dual-zone climate control and spacious luggage room.",
    image: u("1549399542-7e3f8b79c341"),
    gallery: [
      u("1494976388531-d1058494cdd8"),
      u("1605515298946-d0573716b55b"),
      u("1511919884226-fd3cad34687c"),
    ],
    isAvailable: true,
    isApproved: false,
    isDemo: true,
    documents: {
      registration: "/demo-docs/sample-registration.svg",
      insurance: "/demo-docs/sample-insurance.svg",
    },
  },
];

const DEMO_FALLBACK_APPROVED_CARS = [
  {
    brand: "BMW",
    model: "5 Series",
    year: 2022,
    category: "Sedan",
    seating_capacity: 5,
    fuel_type: "petrol",
    transmission: "Automatic",
    pricePerDay: 135,
    country: "South Africa",
    location: "Cape Town",
    contact: {
      phone: "+27 21 000 0303",
      address: "18 Demo Boulevard, Gardens (Sample)",
    },
    description:
      "2022 BMW 5 Series executive sedan available in Cape Town. Smooth automatic transmission, premium sound system, navigation, and spotless interior for coastal drives.",
    image: u("1617531653332-bd46c24f2068"),
    gallery: [
      u("1503376780353-7e6692767b70"),
      u("1549317661-bd32c8ce0db2"),
    ],
    isAvailable: true,
    isApproved: true,
    isDemo: true,
    approvedAt: new Date(),
  },
  {
    brand: "Lexus",
    model: "RX",
    year: 2021,
    category: "SUV",
    seating_capacity: 5,
    fuel_type: "petrol",
    transmission: "Automatic",
    pricePerDay: 125,
    country: "Ghana",
    location: "Accra",
    contact: {
      phone: "+233 20 000 0404",
      address: "5 Demo Lane, Cantonments (Sample)",
    },
    description:
      "2021 Lexus RX luxury crossover SUV available in Accra. Quiet cabin, cooled seats, backup camera, and dependable comfort for airport pickups and city meetings.",
    image: u("1555215695-3004980ad54e"),
    gallery: [
      u("1583121274602-3e2820c69888"),
      u("1544636331-e26879cd4d9b"),
    ],
    isAvailable: true,
    isApproved: true,
    isDemo: true,
    approvedAt: new Date(),
  },
];

// Lazily finds or creates the sandboxed Demo Admin account without ever
// modifying or exposing the real super-admin credentials.
export const findOrCreateDemoAdmin = async () => {
  const existing = await User.findOne({ email: DEMO_ADMIN_EMAIL });
  if (existing) {
    if (!existing.isDemo || existing.role !== "admin") {
      throw new Error(
        `Refusing to use ${DEMO_ADMIN_EMAIL}: account exists and is not a demo admin`
      );
    }
    return existing;
  }

  const randomPassword = crypto.randomBytes(32).toString("hex");
  const hashedPassword = await bcrypt.hash(randomPassword, 10);

  return User.create({
    name: "Demo Admin",
    email: DEMO_ADMIN_EMAIL,
    password: hashedPassword,
    role: "admin",
    isDemo: true,
  });
};

const findOrCreateDemoHost = async () => {
  const existing = await User.findOne({ email: DEMO_HOST_EMAIL });
  if (existing) return existing;

  const randomPassword = crypto.randomBytes(32).toString("hex");
  const hashedPassword = await bcrypt.hash(randomPassword, 10);

  return User.create({
    name: "Amina Okafor (Demo Host)",
    email: DEMO_HOST_EMAIL,
    password: hashedPassword,
    role: "owner",
    isDemo: true,
  });
};

// Non-destructively ensures recruiters have realistic, non-sensitive demo data
// to inspect in the Admin dashboard if the DB or pending queue is empty.
export const ensureDemoAdminData = async ({ forcePending = false } = {}) => {
  const summary = { approvedSeeded: 0, pendingSeeded: 0 };

  const totalCars = await Car.countDocuments();
  const pendingCount = await Car.countDocuments({
    isApproved: false,
    rejectionReason: { $in: [null, ""] },
  });

  const needApproved = totalCars === 0;
  const hasSeededDemoPendingBefore = await Car.exists({
    isDemo: true,
    isApproved: false,
  });
  const needPending =
    pendingCount === 0 && (forcePending || !hasSeededDemoPendingBefore);

  if (!needApproved && !needPending) {
    return summary;
  }

  const demoHost = await findOrCreateDemoHost();

  if (needApproved) {
    const docs = DEMO_FALLBACK_APPROVED_CARS.map((car) => ({
      ...car,
      owner: demoHost._id,
    }));
    const inserted = await Car.insertMany(docs);
    summary.approvedSeeded = inserted.length;
  }

  if (needPending) {
    const docs = DEMO_PENDING_CARS.map((car) => ({
      ...car,
      owner: demoHost._id,
    }));
    const inserted = await Car.insertMany(docs);
    summary.pendingSeeded = inserted.length;
  }

  return summary;
};
