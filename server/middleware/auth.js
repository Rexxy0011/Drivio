import jwt from "jsonwebtoken";
import User from "../models/User.js";

const unauthorized = (res) =>
  res.status(401).json({ success: false, message: "Not authorized" });

export const DEMO_READ_ONLY_RESPONSE = {
  success: false,
  code: "DEMO_READ_ONLY",
  message: "Demo Admin mode is read-only. Changes are disabled.",
};

const READ_ONLY_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const ALLOWED_DEMO_MUTATION_PATHS = new Set(["/api/admin/logout"]);

const extractToken = (req) => {
  const auth = req.headers.authorization;
  if (!auth) return null;
  return auth.startsWith("Bearer ") ? auth.split(" ")[1] : auth;
};

export const protect = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return unauthorized(res);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded?.isAdmin) {
      if (decoded?.isDemo) {
        if (!decoded?.userId) return unauthorized(res);
        const demoUser = await User.findById(decoded.userId).select(
          "-password -resetOtp -resetOtpExpireAt"
        );
        if (!demoUser || !demoUser.isDemo || demoUser.role !== "admin") {
          return unauthorized(res);
        }
        req.user = {
          _id: demoUser._id,
          name: demoUser.name,
          email: demoUser.email,
          role: "admin",
          isAdmin: true,
          isDemo: true,
        };
        return next();
      }

      req.user = {
        _id: "admin",
        name: "Admin",
        email: process.env.ADMIN_EMAIL || "admin@drivio.you",
        role: "admin",
        isAdmin: true,
        isDemo: false,
      };
      return next();
    }

    if (!decoded?.userId) return unauthorized(res);

    const user = await User.findById(decoded.userId).select(
      "-password -resetOtp -resetOtpExpireAt"
    );
    if (!user) return unauthorized(res);

    req.user = user;
    next();
  } catch {
    return unauthorized(res);
  }
};

export const requireOwner = (req, res, next) => {
  if (req.user?.role !== "owner") {
    return res.status(403).json({ success: false, message: "Not authorized" });
  }
  next();
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, message: "Not authorized" });
  }
  next();
};

// Reusable read-only guard enforced at the API layer for Demo Admin sessions.
// Works both after `protect` (inspecting `req.user.isDemo`) and on public
// mutating endpoints when a demo admin bearer token is attached.
export const blockDemoMutations = (req, res, next) => {
  if (READ_ONLY_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  let isDemoRequest = Boolean(req.user?.isDemo);

  if (!isDemoRequest) {
    const token = extractToken(req);
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded?.isDemo === true) {
          isDemoRequest = true;
        }
      } catch {
        // Ignore invalid/expired token on public routes; let downstream auth handle it
      }
    }
  }

  if (!isDemoRequest) {
    return next();
  }

  const fullPath = `${req.baseUrl || ""}${req.path || ""}`.replace(/\/+$/, "");
  if (ALLOWED_DEMO_MUTATION_PATHS.has(fullPath)) {
    return next();
  }

  return res.status(403).json(DEMO_READ_ONLY_RESPONSE);
};
