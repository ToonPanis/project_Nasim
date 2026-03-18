import mongoose, { Schema, Document, Types } from "mongoose";

/**
 * Subtypes
 */
export interface IOrderItem {
  productId?: Types.ObjectId;
  name: string;
  unitPrice: number;        // prijs NA korting
  originalPrice: number;    // originele prijs
  sale: number;
  quantity: number;
  subtotal: number;
}

export interface ICustomer {
  fullName: string;
  email: string;
  phone: string;
  address1: string;
  address2?: string;
  postalCode: string;
  city: string;
  country: string;
  notes?: string;
}

/**
 * Order interface
 */
export interface IOrder extends Document {
  items: IOrderItem[];
  totals: {
    total: number;
  };
  customer: ICustomer;      // 👈 BELANGRIJK: nooit null
  status: "pending" | "confirmed" | "cancelled";
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Schema
 */
const OrderSchema = new Schema<IOrder>(
  {
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: "Product", required: false },
        name: { type: String, required: true },
        unitPrice: { type: Number, required: true },
        originalPrice: { type: Number, required: true },
        sale: { type: Number, default: 0 },
        quantity: { type: Number, required: true },
        subtotal: { type: Number, required: true }
      }
    ],

    totals: {
      total: { type: Number, required: true }
    },

    customer: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      address1: { type: String, required: true },
      address2: { type: String, default: "" },
      postalCode: { type: String, required: true },
      city: { type: String, required: true },
      country: { type: String, required: true },
      notes: { type: String, default: "" }
    },

    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled"],
      default: "pending"
    }
  },
  { timestamps: true }
);

/**
 * Model
 */
export const Order = mongoose.model<IOrder>("Order", OrderSchema);
