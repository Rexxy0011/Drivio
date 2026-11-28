import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Car from "../models/Car.js";

// Generate JWT token
const generateToken = (userId) => {
  const payload = { userId };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 6) {
      return res.json({
        success: false,
        message: "Please fill all the fields",
      });
    }

    // check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.json({ success: false, message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });

    const token = generateToken(user._id.toString());
    return res.json({ success: true, token });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Invalid credentials" });
    }

    const token = generateToken(user._id.toString());
    return res.json({ success: true, token });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// Get user data using token (jwt)
export const getUserData = async (req, res) => {
  try {
    const { user } = req;
    return res.json({ success: true, user });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};
// get all cars for the front end (only approved + available listings)
export const getCars = async (req, res) => {
  try {
    const cars = await Car.find({ isAvailable: true, isApproved: true }).populate(
      "owner",
      "name"
    );
    res.json({ success: true, cars });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// Forgot password — generates a 15-minute one-time reset JWT (demo mode returns resetPath)
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.json({ success: false, message: "Please enter your email" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({
        success: false,
        message: "No account found with that email",
      });
    }

    const secret = process.env.JWT_SECRET + user.password;
    const resetToken = jwt.sign(
      { userId: user._id.toString(), purpose: "password-reset" },
      secret,
      { expiresIn: "15m" }
    );

    const resetPath = `/reset-password/${user._id}/${resetToken}`;
    console.log(`[Password Reset Demo Link] ${resetPath}`);

    return res.json({
      success: true,
      message: "Password reset link generated (valid for 15 minutes)",
      resetPath,
    });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// Reset password — verifies one-time JWT signed with current password hash
export const resetPassword = async (req, res) => {
  try {
    const { userId, token, password } = req.body;

    if (!userId || !token || !password || password.length < 6) {
      return res.json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.json({
        success: false,
        message: "Invalid or expired reset link",
      });
    }

    const secret = process.env.JWT_SECRET + user.password;
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch {
      return res.json({
        success: false,
        message: "Invalid or expired reset link",
      });
    }

    if (
      decoded?.purpose !== "password-reset" ||
      decoded?.userId !== user._id.toString()
    ) {
      return res.json({
        success: false,
        message: "Invalid or expired reset link",
      });
    }

    user.password = await bcrypt.hash(password, 10);
    await user.save();

    return res.json({
      success: true,
      message: "Password reset successful. Please log in.",
    });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};
