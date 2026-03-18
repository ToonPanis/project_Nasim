import "dotenv/config";
import bcrypt from "bcrypt";
import { connectDB } from "../db";
import { User } from "../models/User";

async function run() {
  await connectDB();

  const email = String(process.env.ADMIN_EMAIL || "admin@webshop.be").toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "admin123");

  const existing = await User.findOne({ email });
  if (existing) {
    console.log("✅ Admin bestaat al:", email);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ email, passwordHash, role: "admin" });

  console.log("✅ Admin aangemaakt:", email, " / ", password);
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
