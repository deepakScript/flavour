import { RestaurantModel, type IRestaurant } from "../models/restaurant.model.js";
import { MenuItemModel, type IMenuItem } from "../models/menuItem.model.js";

// ─── Query Options ────────────────────────────────────────────────────────────

export interface NearbyOptions {
  lat: number;
  lng: number;
  /** Radius in meters. Defaults to 5000m (5km). */
  radius?: number;
}

// ─── Repository ───────────────────────────────────────────────────────────────

export class RestaurantRepository {
  /**
   * Fetch all open restaurants.
   * When lat/lng are provided, filters by proximity using MongoDB $nearSphere.
   */
  async findAll(nearby?: NearbyOptions): Promise<IRestaurant[]> {
    if (nearby) {
      const { lat, lng, radius = 5000 } = nearby;
      return RestaurantModel.find({
        isOpen: true,
        location: {
          $nearSphere: {
            $geometry: {
              type: "Point",
              coordinates: [lng, lat], // GeoJSON is [lng, lat]
            },
            $maxDistance: radius,
          },
        },
      }).lean();
    }

    return RestaurantModel.find({ isOpen: true })
      .sort({ rating: -1 })
      .lean();
  }

  /**
   * Find a single restaurant by its MongoDB ObjectId.
   */
  async findById(id: string): Promise<IRestaurant | null> {
    return RestaurantModel.findById(id).lean();
  }

  /**
   * Fetch all available menu items belonging to a restaurant.
   */
  async findMenuByRestaurantId(restaurantId: string): Promise<IMenuItem[]> {
    return MenuItemModel.find({
      restaurantId,
      isAvailable: true,
    })
      .sort({ category: 1, name: 1 })
      .lean();
  }
}

export const restaurantRepository = new RestaurantRepository();
