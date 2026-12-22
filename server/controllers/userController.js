import crypto from "crypto";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Car from "../models/Car.js";
import { DEMO_READ_ONLY_RESPONSE } from "../middleware/auth.js";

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
    if (user.isDemo || user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Please use the Admin sign-in portal",
      });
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

// Step 1 — Request 6-digit password reset OTP
export const sendResetOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({
        success: false,
        message: "No account found with that email",
      });
    }

    if (user.isDemo || user.role === "admin") {
      return res.status(403).json(DEMO_READ_ONLY_RESPONSE);
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.resetOtp = await bcrypt.hash(otp, 10);
    user.resetOtpExpireAt = Date.now() + 10 * 60 * 1000;
    await user.save();

    // TODO: Send `otp` via Nodemailer / Resend in production
    console.log(`[Password Reset OTP] ${email}: ${otp}`);

    const response = {
      success: true,
      message: "Reset code generated (valid for 10 minutes)",
    };
    if (process.env.DEMO_RESET_OTP !== "false") {
      response.devOtp = otp;
    }
    return res.json(response);
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// Step 2 — Verify 6-digit OTP & reset password
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.json({
        success: false,
        message: "Email, code, and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const user = await User.findOne({ email });
    if (user && (user.isDemo || user.role === "admin")) {
      return res.status(403).json(DEMO_READ_ONLY_RESPONSE);
    }
    if (!user || !user.resetOtp) {
      return res.json({
        success: false,
        message: "Invalid or expired reset code",
      });
    }

    if (user.resetOtpExpireAt < Date.now()) {
      user.resetOtp = "";
      user.resetOtpExpireAt = 0;
      await user.save();
      return res.json({
        success: false,
        message: "Reset code has expired",
      });
    }

    const isValid = await bcrypt.compare(String(otp).trim(), user.resetOtp);
    if (!isValid) {
      return res.json({ success: false, message: "Invalid reset code" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtp = "";
    user.resetOtpExpireAt = 0;
    await user.save();

    return res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error(error.message);
    return res.json({ success: false, message: error.message });
  }
};
