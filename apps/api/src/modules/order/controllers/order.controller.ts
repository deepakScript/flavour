import type { Request, Response } from "express";
import { asyncHandler } from "../../../middlware/asyncHandler.js";
import { orderService, OrderService } from "../services/order.service.js";
import { logger } from "@repo/logger/api";

export class OrderController {
  constructor(private readonly service: OrderService = orderService) {}

  /**
   * POST /api/v1/orders
   */
  createOrder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { deliveryAddress } = req.body;
    logger.info("HTTP POST /api/v1/orders received", { userId, deliveryAddress });

    const order = await this.service.createOrder(userId, deliveryAddress);

    res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: order,
    });
  });

  /**
   * GET /api/v1/orders
   */
  getOrders = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    logger.info("HTTP GET /api/v1/orders received", { userId });

    const ordersList = await this.service.getOrders(userId);

    res.status(200).json({
      success: true,
      data: ordersList,
    });
  });

  /**
   * GET /api/v1/orders/:orderId
   */
  getOrderById = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const orderId = req.params.orderId as string;
    logger.info("HTTP GET /api/v1/orders/:orderId received", { userId, orderId });

    const order = await this.service.getOrderById(userId, orderId);

    res.status(200).json({
      success: true,
      data: order,
    });
  });

  /**
   * PATCH /api/v1/orders/:orderId/cancel
   */
  cancelOrder = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const orderId = req.params.orderId as string;
    logger.info("HTTP PATCH /api/v1/orders/:orderId/cancel received", { userId, orderId });

    const order = await this.service.cancelOrder(userId, orderId);

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: order,
    });
  });
}

export const orderController = new OrderController();
