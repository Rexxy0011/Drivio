import "dotenv/config";
import mongoose from "mongoose";
import {
  findOrCreateDemoAdmin,
  ensureDemoAdminData,
} from "../configs/demoAdmin.js";

// Idempotent, non-destructive seed script for Demo Admin exploration.
// Usage: node scripts/seedDemoData.js
async function run() {
  await mongoose.connect(`${process.env.MONGODB_URI}/Drivio`);
  console.log("Connected to MongoDB");

  const demoAdmin = await findOrCreateDemoAdmin();
  console.log(`Demo Admin account ready: ${demoAdmin.email} (isDemo: ${demoAdmin.isDemo})`);

  const summary = await ensureDemoAdminData({ forcePending: true });
  console.log(
    `Demo data check complete — approved seeded: ${summary.approvedSeeded}, pending seeded: ${summary.pendingSeeded}`
  );

  await mongoose.disconnect();
  process.exit(0);
}

run().catch(async (err) => {
  console.error("Demo seed failed:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
