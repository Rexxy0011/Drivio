import express from "express";
import {
  checkAvailabilityOfCar,
  bookCar,
  getOwnerBookings,
  getUserBookings,
  changeBookingStatus,
} from "../controllers/BookingController.js";
import { protect, blockDemoMutations } from "../middleware/auth.js";

const bookingRouter = express.Router();

bookingRouter.post("/check-availability", checkAvailabilityOfCar);
bookingRouter.post("/create", protect, blockDemoMutations, bookCar);
bookingRouter.get("/user", protect, blockDemoMutations, getUserBookings);
bookingRouter.get("/owner", protect, blockDemoMutations, getOwnerBookings);
bookingRouter.post(
  "/change-status",
  protect,
  blockDemoMutations,
  changeBookingStatus
);

export default bookingRouter;
