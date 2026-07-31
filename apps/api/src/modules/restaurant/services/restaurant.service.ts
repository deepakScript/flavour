import { logger } from "@repo/logger/api";
import { cacheGetOrSet } from "@repo/cache";
import { ApiError } from "../../../common/ApiError.js";
import {
  restaurantRepository,
  RestaurantRepository,
  type NearbyOptions,
} from "../repositories/restaurant.repository.js";
import {
  menuItemRepository,
  MenuItemRepository,
} from "../repositories/menuItem.repository.js";
import {
  CacheTTL,
  restaurantListKey,
  restaurantByIdKey,
  menuItemByIdKey,
} from "../../../config/cache.config.js";
import type { IRestaurant } from "../models/restaurant.model.js";
import type { IMenuItem } from "../models/menuItem.model.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RestaurantWithMenu {
  restaurant: IRestaurant;
  menu: IMenuItem[];
}

export interface GetRestaurantsOptions {
  lat?: number;
  lng?: number;
  /** Radius in meters (only used when lat+lng are present). Default: 5000 */
  radius?: number;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class RestaurantService {
  constructor(
    private readonly restaurants: RestaurantRepository = restaurantRepository,
    private readonly menuItems: MenuItemRepository = menuItemRepository
  ) {}

  /**
   * Get all restaurants (or nearby if lat/lng provided).
   * Results are cached in Redis using a location-bucketed key.
   */
  async getRestaurants(opts: GetRestaurantsOptions): Promise<IRestaurant[]> {
    const isNearby = opts.lat !== undefined && opts.lng !== undefined;

    const cacheKey = restaurantListKey(
      isNearby
        ? { lat: opts.lat!, lng: opts.lng!, radius: opts.radius }
        : undefined
    );

    logger.info("Fetching restaurant list", {
      cacheKey,
      nearby: isNearby,
    });

    const nearby: NearbyOptions | undefined = isNearby
      ? { lat: opts.lat!, lng: opts.lng!, radius: opts.radius }
      : undefined;

    return cacheGetOrSet<IRestaurant[]>(
      cacheKey,
      () => this.restaurants.findAll(nearby),
      CacheTTL.RESTAURANT_LIST
    );
  }

  /**
   * Get a restaurant by ID along with all of its available menu items.
   * Result is cached as a combined object in Redis.
   */
  async getRestaurantById(id: string): Promise<RestaurantWithMenu> {
    const cacheKey = restaurantByIdKey(id);

    logger.info("Fetching restaurant by ID", { id, cacheKey });

    return cacheGetOrSet<RestaurantWithMenu>(
      cacheKey,
      async () => {
        const restaurant = await this.restaurants.findById(id);

        if (!restaurant) {
          throw ApiError.notFound("Restaurant");
        }

        const menu = await this.restaurants.findMenuByRestaurantId(
          restaurant._id.toString()
        );

        return { restaurant, menu };
      },
      CacheTTL.RESTAURANT_DETAIL
    );
  }

  /**
   * Get a single menu item by its ID.
   * Result is cached individually in Redis.
   */
  async getMenuItemById(id: string): Promise<IMenuItem> {
    const cacheKey = menuItemByIdKey(id);

    logger.info("Fetching menu item by ID", { id, cacheKey });

    return cacheGetOrSet<IMenuItem>(
      cacheKey,
      async () => {
        const item = await this.menuItems.findById(id);

        if (!item) {
          throw ApiError.notFound("Menu item");
        }

        return item;
      },
      CacheTTL.MENU_ITEM
    );
  }
}

export const restaurantService = new RestaurantService();
