import express from "express";
import { protect, blockDemoMutations } from "../middleware/auth.js";
import {
  flutterwaveWebhook,
  verifyPayment,
} from "../controllers/PaymentController.js";

const paymentRouter = express.Router();

paymentRouter.post("/flutterwave/webhook", blockDemoMutations, flutterwaveWebhook);
paymentRouter.post("/verify", protect, blockDemoMutations, verifyPayment);

export default paymentRouter;
