import type { Request, Response } from "express";
import { logger } from "@repo/logger/api";
import { asyncHandler } from "../../../middlware/asyncHandler.js";
import {
  restaurantService,
  RestaurantService,
} from "../services/restaurant.service.js";

export class RestaurantController {
  constructor(
    private readonly service: RestaurantService = restaurantService
  ) {}

  /**
   * GET /api/v1/menu/restaurants
   *
   * Optional query params for nearby filtering:
   *   ?lat=27.7&lng=85.3&radius=5000
   *
   * Without lat/lng → returns all open restaurants sorted by rating.
   * With lat/lng    → returns open restaurants within `radius` meters (default 5km).
   */
  listRestaurants = asyncHandler(async (req: Request, res: Response) => {
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
    const lng = req.query.lng ? parseFloat(req.query.lng as string) : undefined;
    const radius = req.query.radius
      ? parseInt(req.query.radius as string, 10)
      : undefined;

    logger.info("HTTP GET /api/v1/menu/restaurants", { lat, lng, radius });

    const restaurants = await this.service.getRestaurants({ lat, lng, radius });

    res.status(200).json({
      success: true,
      count: restaurants.length,
      data: restaurants,
    });
  });

  /**
   * GET /api/v1/menu/restaurants/:id
   *
   * Returns the restaurant document + all its available menu items.
   */
  getRestaurantById = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;

    logger.info("HTTP GET /api/v1/menu/restaurants/:id", { id });

    const { restaurant, menu } = await this.service.getRestaurantById(id);

    res.status(200).json({
      success: true,
      data: {
        restaurant,
        menu,
      },
    });
  });

  /**
   * GET /api/v1/menu/items/:id
   *
   * Returns a single menu item by its MongoDB ObjectId.
   */
  getMenuItemById = asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;

    logger.info("HTTP GET /api/v1/menu/items/:id", { id });

    const item = await this.service.getMenuItemById(id);

    res.status(200).json({
      success: true,
      data: item,
    });
  });
}

export const restaurantController = new RestaurantController();
