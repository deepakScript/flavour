import { Router } from "express";
import { cartController } from "../controllers/cart.controller.js";
import { requireAuth } from "../../auth/middleware/auth.middleware.js";

const router = Router();

// Apply requireAuth middleware to protect all cart actions
router.use(requireAuth);

/**
 * @route   GET /api/v1/cart
 * @desc    Get current user's cart (populated with MongoDB menuItem details)
 * @access  Protected (Bearer Token)
 */
router.get("/", cartController.getCart);

/**
 * @route   POST /api/v1/cart/items
 * @desc    Add item to cart
 * @access  Protected (Bearer Token)
 */
router.post("/items", cartController.addItem);

/**
 * @route   PATCH /api/v1/cart/items/:cartItemId
 * @desc    Update quantity of a specific cart item
 * @access  Protected (Bearer Token)
 */
router.patch("/items/:cartItemId", cartController.updateItemQuantity);

/**
 * @route   DELETE /api/v1/cart/items/:cartItemId
 * @desc    Remove a specific item from the cart
 * @access  Protected (Bearer Token)
 */
router.delete("/items/:cartItemId", cartController.removeItem);

/**
 * @route   DELETE /api/v1/cart
 * @desc    Empty current cart
 * @access  Protected (Bearer Token)
 */
router.delete("/", cartController.clearCart);

export default router;
