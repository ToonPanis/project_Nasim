import { Router } from "express";
import { Product } from "../models/Product";
import { Category } from "../models/Category";
import { Order } from "../models/Order";
import { sendAdminOrderEmail, sendCustomerOrderEmail } from "../services/orderEmail";
import { buildInvoicePdf } from "../services/invoicePdf";


function calcUnitPrice(price: number, sale: number) {
  const p = Number(price) || 0;
  const s = Number(sale) || 0;
  const discounted = s > 0 ? p * (1 - s / 100) : p;
  return Math.max(0, discounted);
}

const router = Router();

router.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

router.get("/", async (req, res) => {
  const products = await Product.find().populate("category").lean();
  const featured = products.slice(0, 4);
  const sales = products.filter(p => (p.sale ?? 0) > 0);

  res.render("pages/home", { title: "Home", featured, sales });
});

router.get("/products", async (req, res) => {
  const products = await Product.find().populate("category").lean();
  res.render("pages/products", { title: "Alle producten", products });
});

router.get("/products/:id", async (req, res) => {
  const product = await Product.findById(req.params.id).populate("category").lean();
  if (!product) return res.status(404).send("Product niet gevonden");
  res.render("pages/product-detail", { title: product.name, product });
});

router.get("/categories", async (req, res) => {
  const categories = await Category.find().lean();
  const counts = await Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]);
  const countMap = new Map(counts.map(x => [String(x._id), x.count]));

  const withCount = categories.map(c => ({
    ...c,
    count: countMap.get(String(c._id)) ?? 0
  }));

  res.render("pages/categories", { title: "Categorieën", categories: withCount });
});

router.get("/categories/:slug", async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug }).lean();
  if (!category) return res.status(404).send("Categorie niet gevonden");

  const products = await Product.find({ category: category._id }).populate("category").lean();
  res.render("pages/category", { title: category.name, category: category.name, products });
});

router.get("/cart", (req, res) => {
  res.render("pages/cart", { title: "Winkelmand" });
});

router.get("/contact", (req, res) => {
  res.render("pages/contact", { title: "Contact" });
});

router.get("/login", (req, res) => {
  res.render("pages/login", { title: "Login", error: null });
});

router.get("/checkout", (req, res) => {
  res.render("pages/checkout", { title: "Afrekenen" });
});

router.get("/orders/:id/invoice.pdf", async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) return res.status(404).send("Order niet gevonden");

  const pdfBuffer = await buildInvoicePdf(order);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="bestelbon-${order._id}.pdf"`);
  res.send(pdfBuffer);
});

router.post("/checkout", async (req, res) => {
  try {
    console.log("📦 Checkout POST ontvangen");
    console.log("Body keys:", Object.keys(req.body));

    const cartJSON = String(req.body.cartJSON || "[]");
    let cart: any[] = [];
    try { cart = JSON.parse(cartJSON); } catch { cart = []; }

    console.log("Cart length:", Array.isArray(cart) ? cart.length : "not array");

    if (!Array.isArray(cart) || cart.length === 0) {
      console.log("⚠️ Lege cart -> redirect /cart");
      return res.redirect("/cart");
    }

    const items = cart.map((p) => {
      const qty = Number(p.quantity) || 1;
      const originalPrice = Number(p.price) || 0;
      const sale = Number(p.sale) || 0;
      const unitPrice = calcUnitPrice(originalPrice, sale);
      const subtotal = unitPrice * qty;

      return {
        productId: p._id || undefined,
        name: String(p.name || ""),
        unitPrice,
        originalPrice,
        sale,
        quantity: qty,
        subtotal
      };
    });

    const total = items.reduce((sum, i) => sum + i.subtotal, 0);

    const order = await Order.create({
      items,
      totals: { total },
      customer: {
        fullName: String(req.body.fullName || ""),
        email: String(req.body.email || ""),
        phone: String(req.body.phone || ""),
        address1: String(req.body.address1 || ""),
        address2: String(req.body.address2 || ""),
        postalCode: String(req.body.postalCode || ""),
        city: String(req.body.city || ""),
        country: String(req.body.country || ""),
        notes: String(req.body.notes || "")
      },
      status: "pending"
    });

    // Email mag nooit de confirmatie blokkeren
    try {
  await sendAdminOrderEmail(order);
  console.log("📧 Admin mail verzonden");
} catch (e) {
  console.error("❌ Admin mail fout:", e);
}

try {
  await sendCustomerOrderEmail(order);
  console.log("📧 Klant mail verzonden");
} catch (e) {
  console.error("❌ Klant mail fout:", e);
}


    console.log("✅ Order gemaakt:", String(order._id));

    return res.render("pages/order-confirmation", {
      title: "Bestelling geplaatst",
      orderId: String(order._id),
      email: order.customer.email
    });
  } catch (err) {
    console.error("❌ Checkout error:", err);
    return res.status(500).send("Er ging iets mis bij het plaatsen van je bestelling.");
  }

  
});


export default router;
