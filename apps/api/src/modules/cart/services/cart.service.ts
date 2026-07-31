import { cartRepository, CartRepository } from "../repositories/cart.repository.js";
import { MenuItemModel } from "../../restaurant/models/menuItem.model.js";
import { ApiError } from "../../../common/ApiError.js";
import { logger } from "@repo/logger/api";

export interface PopulatedCartItem {
  id: string;
  menuItemId: string;
  quantity: number;
  name: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
}

export interface PopulatedCart {
  id: string;
  userId: string;
  items: PopulatedCartItem[];
  totalAmount: number;
}

export class CartService {
  constructor(private readonly repository: CartRepository = cartRepository) {}

  /**
   * Fetch user cart and resolve item references with MongoDB MenuItem details
   */
  async getCart(userId: string): Promise<PopulatedCart> {
    const cart = await this.repository.getOrCreate(userId);
    
    const populatedItems: PopulatedCartItem[] = [];
    let totalAmount = 0;

    for (const item of cart.items) {
      const menuItem = await MenuItemModel.findById(item.menuItemId).lean();
      
      if (menuItem) {
        const price = menuItem.price;
        const itemTotal = price * item.quantity;
        totalAmount += itemTotal;

        populatedItems.push({
          id: item.id,
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          name: menuItem.name,
          price,
          imageUrl: menuItem.imageUrl,
          isAvailable: menuItem.isAvailable,
        });
      } else {
        // Handle orphaned menu item references (e.g. deleted from Mongo)
        logger.warn(`Orphaned cart item found: ${item.menuItemId} in cart: ${cart.id}`);
      }
    }

    return {
      id: cart.id,
      userId: cart.userId,
      items: populatedItems,
      totalAmount: Number(totalAmount.toFixed(2)),
    };
  }

  /**
   * Add a menu item to the cart.
   */
  async addItem(userId: string, menuItemId: string, quantity: number): Promise<PopulatedCart> {
    if (quantity <= 0) {
      throw ApiError.badRequest("Quantity must be a positive integer.");
    }

    // 1. Validate MenuItem existence and availability in MongoDB
    const menuItem = await MenuItemModel.findById(menuItemId);
    if (!menuItem) {
      throw ApiError.notFound("Menu item");
    }
    if (!menuItem.isAvailable) {
      throw ApiError.badRequest("Selected menu item is currently unavailable.");
    }

    // 2. Get or create Cart
    const cart = await this.repository.getOrCreate(userId);

    // 3. Check if item already exists in cart
    const existingItem = await this.repository.findItem(cart.id, menuItemId);

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      await this.repository.updateItemQuantity(existingItem.id, newQuantity);
    } else {
      await this.repository.addItem(cart.id, menuItemId, quantity);
    }

    return this.getCart(userId);
  }

  /**
   * Update the quantity of an item in the cart.
   */
  async updateItemQuantity(userId: string, cartItemId: string, quantity: number): Promise<PopulatedCart> {
    if (quantity <= 0) {
      // Deletes the item if quantity is zero or negative
      await this.repository.removeItem(cartItemId);
    } else {
      await this.repository.updateItemQuantity(cartItemId, quantity);
    }

    return this.getCart(userId);
  }

  /**
   * Remove a single item from the cart.
   */
  async removeItem(userId: string, cartItemId: string): Promise<PopulatedCart> {
    await this.repository.removeItem(cartItemId);
    return this.getCart(userId);
  }

  /**
   * Remove all items from the cart.
   */
  async clearCart(userId: string): Promise<PopulatedCart> {
    const cart = await this.repository.getOrCreate(userId);
    await this.repository.clearCart(cart.id);
    return this.getCart(userId);
  }
}

export const cartService = new CartService();
