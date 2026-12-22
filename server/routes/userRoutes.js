import express from "express";
import {
  getUserData,
  loginUser,
  registerUser,
  getCars,
  sendResetOtp,
  resetPassword,
} from "../controllers/userController.js";
import { protect, blockDemoMutations } from "../middleware/auth.js";

const userRouter = express.Router();

userRouter.post("/register", blockDemoMutations, registerUser);
userRouter.post("/login", blockDemoMutations, loginUser);
userRouter.post("/forgot-password", blockDemoMutations, sendResetOtp);
userRouter.post("/reset-password", blockDemoMutations, resetPassword);
userRouter.get("/data", protect, blockDemoMutations, getUserData);
userRouter.get("/cars", getCars);

export default userRouter;
