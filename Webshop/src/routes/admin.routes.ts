import { Router } from "express";
import { requireAdmin } from "../Middleware/auth.middleware";
import { Product } from "../models/Product";
import { Category } from "../models/Category";
import multer from "multer";
import path from "path";

const router = Router();

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

router.use(requireAdmin);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(process.cwd(), "public", "uploads")),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({ storage });

router.get("/", async (req, res) => {
  const products = await Product.find().populate("category").lean();
  const categories = await Category.find().lean();
  res.render("admin/dashboard", { title: "Admin", products, categories });
});

// Categories
router.post("/categories", async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) return res.redirect("/admin");
  const slug = slugify(name);
  await Category.create({ name, slug });
  res.redirect("/admin");
});

router.post("/categories/delete/:id", async (req, res) => {
  await Product.deleteMany({ category: req.params.id });
  await Category.findByIdAndDelete(req.params.id);
  res.redirect("/admin");
});

// Products
router.post("/products", upload.single("image"), async (req, res) => {
  const name = String(req.body.name || "").trim();
  const price = Number(req.body.price);
  const sale = Number(req.body.sale || 0);
  const categoryId = String(req.body.categoryId || "");

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : "";

  if (!name || Number.isNaN(price) || !categoryId) return res.redirect("/admin");

  await Product.create({ name, price, sale, category: categoryId, imageUrl });
  res.redirect("/admin");
});


router.post("/products/delete/:id", async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.redirect("/admin");
});

export default router;
