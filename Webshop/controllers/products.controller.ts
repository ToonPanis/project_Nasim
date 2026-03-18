import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  sale?: number;
  description?: string;
  image?: string;
}

interface Category {
  name: string;
  slug: string;
}

interface Data {
  products: Product[];
  categories: Category[];
}

// JSON-bestand laden
const dataPath = path.join(__dirname, '../data/products.json');
const rawData = fs.readFileSync(dataPath, 'utf-8');
const data: Data = JSON.parse(rawData);

// Alle producten
export const getAllProducts = (_req: Request, res: Response) => {
  res.json(data.products);
};

// Product by ID
export const getProductById = (req: Request, res: Response) => {
  const product = data.products.find(p => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ message: 'Product niet gevonden' });
  res.json(product);
};

// Alle categorieën
export const getCategories = (_req: Request, res: Response) => {
  res.json(data.categories);
};

// Producten per categorie
export const getProductsByCategory = (req: Request, res: Response) => {
  const slug = req.params.slug.toLowerCase();
  const filtered = data.products.filter(
    p => p.category.toLowerCase().replace(' ', '-') === slug
  );
  res.json(filtered);
};
