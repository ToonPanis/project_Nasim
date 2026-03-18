import "dotenv/config";
import path from "path";
import express from "express";
import { connectDB } from "./db";
import { sessionMiddleware } from "./session";
import "./types/index";


import pagesRoutes from "./routes/pages.routes";
import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";

async function main() {
  await connectDB();

  const app = express();

  app.set("view engine", "ejs");
  app.set("views", path.join(process.cwd(), "views")); // <- belangrijk

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  app.use(sessionMiddleware);

  app.use(express.static(path.join(process.cwd(), "public")));

  app.use("/", pagesRoutes);
  app.use("/", authRoutes);      // /login & /logout posts
  app.use("/admin", adminRoutes);

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
