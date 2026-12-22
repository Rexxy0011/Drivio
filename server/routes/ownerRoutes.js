import express from "express";
import {
  protect,
  requireOwner,
  blockDemoMutations,
} from "../middleware/auth.js";
import {
  addCar,
  changeRoleToOwner,
  getOwnerCars,
  toggleCarAvailability,
  deleteCar,
  getDashboardData,
  updateUserImage,
} from "../controllers/OwnerController.js";
import upload from "../middleware/multer.js";

const ownerRouter = express.Router();

// Enforce auth + demo read-only guard before any multer file uploads or mutations
ownerRouter.use(protect, blockDemoMutations);

ownerRouter.post("/change-role", changeRoleToOwner);
ownerRouter.post(
  "/add-car",
  requireOwner,
  upload.fields([
    { name: "images", maxCount: 6 },
    { name: "image", maxCount: 1 },
    { name: "registration", maxCount: 1 },
    { name: "insurance", maxCount: 1 },
  ]),
  addCar
);
ownerRouter.get("/cars", requireOwner, getOwnerCars);
ownerRouter.post("/toggle-car", requireOwner, toggleCarAvailability);
ownerRouter.post("/delete-car", requireOwner, deleteCar);
ownerRouter.get("/dashboard", requireOwner, getDashboardData);
ownerRouter.post("/update-image", upload.single("image"), updateUserImage);

export default ownerRouter;
