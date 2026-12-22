import express from "express";
import {
  protect,
  requireAdmin,
  blockDemoMutations,
} from "../middleware/auth.js";
import { createRateLimiter } from "../middleware/rateLimit.js";
import {
  adminLogin,
  demoAdminLogin,
  getAdminSession,
  adminLogout,
  getAdminOverview,
  listPendingCars,
  listAllCars,
  listAllBookings,
  approveCar,
  rejectCar,
} from "../controllers/AdminController.js";

const adminRouter = express.Router();

const demoLoginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many Demo Admin login attempts. Please wait a few minutes.",
});

// Public admin auth endpoints
adminRouter.post("/login", adminLogin);
adminRouter.post("/demo-login", demoLoginRateLimiter, demoAdminLogin);

// All authenticated admin endpoints enforce admin role + strict read-only guard for Demo Admin
adminRouter.use(protect, requireAdmin, blockDemoMutations);

adminRouter.get("/me", getAdminSession);
adminRouter.post("/logout", adminLogout);
adminRouter.get("/overview", getAdminOverview);
adminRouter.get("/pending-cars", listPendingCars);
adminRouter.get("/cars", listAllCars);
adminRouter.get("/bookings", listAllBookings);
adminRouter.post("/approve-car", approveCar);
adminRouter.post("/reject-car", rejectCar);

export default adminRouter;
