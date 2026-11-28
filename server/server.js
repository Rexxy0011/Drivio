import express from "express";
import "dotenv/config";
import cors from "cors";
import connectDB from "./configs/db.js";
import userRouter from "./routes/userRoutes.js";
import ownerRouter from "./routes/ownerRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import paymentRouter from "./routes/paymentRoutes.js";
import adminRouter from "./routes/adminRoutes.js";

// initialize express app

const app = express();

await connectDB();

// middleware

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("server is running"));
app.use("/api/user", userRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/admin", adminRouter);

app.use((err, req, res, _next) => {
  console.error("Server error:", err.message);
  res
    .status(err.status || 400)
    .json({ success: false, message: err.message || "Request failed" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`server running on port ${PORT}
  
  `)
);
