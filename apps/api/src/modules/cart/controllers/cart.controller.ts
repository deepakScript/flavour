import type { Request, Response } from "express";
import { asyncHandler } from "../../../middlware/asyncHandler.js";
import { cartService, CartService } from "../services/cart.service.js";
import { logger } from "@repo/logger/api";

export class CartController {
  constructor(private readonly service: CartService = cartService) {}

  /**
   * GET /api/v1/cart
   */
  getCart = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    logger.info("HTTP GET /api/v1/cart received", { userId });

    const cart = await this.service.getCart(userId);

    res.status(200).json({
      success: true,
      data: cart,
    });
  });

  /**
   * POST /api/v1/cart/items
   */
  addItem = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const { menuItemId, quantity } = req.body;
    logger.info("HTTP POST /api/v1/cart/items received", { userId, menuItemId, quantity });

    const cart = await this.service.addItem(userId, menuItemId, Number(quantity || 1));

    res.status(200).json({
      success: true,
      message: "Item added to cart successfully.",
      data: cart,
    });
  });

  /**
   * PATCH /api/v1/cart/items/:cartItemId
   */
  updateItemQuantity = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const cartItemId = req.params.cartItemId as string;
    const { quantity } = req.body;
    logger.info("HTTP PATCH /api/v1/cart/items/:cartItemId received", { userId, cartItemId, quantity });

    const cart = await this.service.updateItemQuantity(userId, cartItemId, Number(quantity));

    res.status(200).json({
      success: true,
      message: "Cart item updated successfully.",
      data: cart,
    });
  });

  /**
   * DELETE /api/v1/cart/items/:cartItemId
   */
  removeItem = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    const cartItemId = req.params.cartItemId as string;
    logger.info("HTTP DELETE /api/v1/cart/items/:cartItemId received", { userId, cartItemId });

    const cart = await this.service.removeItem(userId, cartItemId);

    res.status(200).json({
      success: true,
      message: "Item removed from cart successfully.",
      data: cart,
    });
  });

  /**
   * DELETE /api/v1/cart
   */
  clearCart = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.userId;
    logger.info("HTTP DELETE /api/v1/cart received", { userId });

    const cart = await this.service.clearCart(userId);

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully.",
      data: cart,
    });
  });
}

export const cartController = new CartController();
