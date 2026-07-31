import { Router } from "express";
import { orderController } from "../controllers/order.controller.js";
import { requireAuth } from "../../auth/middleware/auth.middleware.js";

const router = Router();

// Apply requireAuth middleware to protect all order actions
router.use(requireAuth);

/**
 * @route   POST /api/v1/orders
 * @desc    Place a new order using the customer's active cart
 * @access  Protected (Bearer Token)
 */
router.post("/", orderController.createOrder);

/**
 * @route   GET /api/v1/orders
 * @desc    List all orders of the logged-in customer
 * @access  Protected (Bearer Token)
 */
router.get("/", orderController.getOrders);

/**
 * @route   GET /api/v1/orders/:orderId
 * @desc    Get order status and item snapshots by ID
 * @access  Protected (Bearer Token)
 */
router.get("/:orderId", orderController.getOrderById);

/**
 * @route   PATCH /api/v1/orders/:orderId/cancel
 * @desc    Cancel a pending or confirmed order
 * @access  Protected (Bearer Token)
 */
router.patch("/:orderId/cancel", orderController.cancelOrder);

export default router;
