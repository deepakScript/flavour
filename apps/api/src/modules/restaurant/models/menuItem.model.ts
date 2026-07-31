import { Schema, model, type Model, Types } from "mongoose";

// ─── Interface ────────────────────────────────────────────────────────────────

export interface IMenuItem {
  _id: Types.ObjectId;
  /** References Restaurant._id */
  restaurantId: Types.ObjectId;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ───────────────────────────────────────────────────────────────────

const MenuItemSchema = new Schema<IMenuItem>(
  {
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    imageUrl: { type: String },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index — fast lookups for "all available items in a restaurant"
MenuItemSchema.index({ restaurantId: 1, isAvailable: 1 });

// ─── Model ────────────────────────────────────────────────────────────────────

export const MenuItemModel: Model<IMenuItem> =
  model<IMenuItem>("MenuItem", MenuItemSchema);
