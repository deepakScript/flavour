import { Router } from "express";
import { restaurantController } from "../controllers/restaurant.controller.js";

const router = Router();

/**
 * @route   GET /api/v1/menu/restaurants
 * @desc    Get all open restaurants. Pass ?lat=&lng=&radius= for nearby filtering.
 * @cache   Redis — 60s (location-bucketed key for nearby, global key for all)
 * @access  Public
 */
router.get("/restaurants", restaurantController.listRestaurants);

/**
 * @route   GET /api/v1/menu/restaurants/:id
 * @desc    Get a single restaurant by ID, including all available menu items
 * @cache   Redis — 120s
 * @access  Public
 */
router.get("/restaurants/:id", restaurantController.getRestaurantById);

/**
 * @route   GET /api/v1/menu/items/:id
 * @desc    Get a single menu item by ID
 * @cache   Redis — 120s
 * @access  Public
 */
router.get("/items/:id", restaurantController.getMenuItemById);

export default router;
