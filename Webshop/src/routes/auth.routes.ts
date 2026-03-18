import { Router } from "express";
import bcrypt from "bcrypt";
import { User } from "../models/User";

const router = Router();

router.post("/login", async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  const password = String(req.body.password || "");

  const user = await User.findOne({ email }).lean();
  if (!user) return res.status(401).render("pages/login", { title: "Login", error: "Foute login" });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).render("pages/login", { title: "Login", error: "Foute login" });

  req.session.user = { id: String(user._id), email: user.email, role: user.role as any };
  res.redirect("/admin");
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

export default router;
