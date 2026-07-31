import { Schema, model, type Model, type Types } from "mongoose";

// ─── Interfaces ───────────────────────────────────────────────────────────────

/**
 * GeoJSON Point for geospatial queries.
 * MongoDB 2dsphere index uses this format for $nearSphere.
 */
export interface GeoJSONPoint {
  type: "Point";
  coordinates: [number, number]; // [longitude, latitude]
}

export interface IRestaurant {
  _id: Types.ObjectId;
  name: string;
  description: string;
  cuisineType: string[];
  address: {
    street: string;
    city: string;
    state: string;
    zipCode?: string;
    country: string;
  };
  /** GeoJSON Point — required for nearby query support */
  location: GeoJSONPoint;
  imageUrl?: string;
  isOpen: boolean;
  rating: number;
  totalRatings: number;
  /** UUID string referencing the Postgres `users.id` of the restaurant owner */
  owner_id: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Schema ───────────────────────────────────────────────────────────────────

const RestaurantSchema = new Schema<IRestaurant>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    cuisineType: {
      type: [String],
      required: true,
      default: [],
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String },
      country: { type: String, required: true, default: "Nepal" },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    imageUrl: { type: String },
    isOpen: { type: Boolean, default: true, index: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalRatings: { type: Number, default: 0 },
    /**
     * References the Postgres user UUID of the restaurant owner.
     * Kept as a plain String — no Mongoose ref since owners live in Postgres.
     */
    owner_id: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true, // Adds createdAt + updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// 2dsphere index — enables MongoDB $nearSphere / $geoWithin geospatial queries
RestaurantSchema.index({ location: "2dsphere" });

// ─── Model ────────────────────────────────────────────────────────────────────

export const RestaurantModel: Model<IRestaurant> =
  model<IRestaurant>("Restaurant", RestaurantSchema);
