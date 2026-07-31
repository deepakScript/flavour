import { db, eq, and } from "@repo/database";
import { carts, cartItems } from "@repo/database/schema";

export class CartRepository {
  /**
   * Find a user's cart including all items.
   */
  async findByUserId(userId: string) {
    const cart = await db.query.carts.findFirst({
      where: eq(carts.userId, userId),
      with: {
        items: true,
      },
    });
    return cart;
  }

  /**
   * Create an empty cart for a user.
   */
  async createCart(userId: string) {
    const [newCart] = await db
      .insert(carts)
      .values({ userId })
      .returning();
    return newCart;
  }

  /**
   * Find a user's cart or create one if it does not exist.
   */
  async getOrCreate(userId: string) {
    let cart = await this.findByUserId(userId);
    if (!cart) {
      const newCart = await this.createCart(userId);
      cart = { ...newCart, items: [] };
    }
    return cart;
  }

  /**
   * Find an item in a specific cart.
   */
  async findItem(cartId: string, menuItemId: string) {
    const [item] = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cartId), eq(cartItems.menuItemId, menuItemId)))
      .limit(1);
    return item;
  }

  /**
   * Add a new item to a cart.
   */
  async addItem(cartId: string, menuItemId: string, quantity: number) {
    const [item] = await db
      .insert(cartItems)
      .values({
        cartId,
        menuItemId,
        quantity,
      })
      .returning();
    return item;
  }

  /**
   * Update the quantity of a cart item.
   */
  async updateItemQuantity(cartItemId: string, quantity: number) {
    const [item] = await db
      .update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, cartItemId))
      .returning();
    return item;
  }

  /**
   * Remove a single item from the cart.
   */
  async removeItem(cartItemId: string) {
    const [deleted] = await db
      .delete(cartItems)
      .where(eq(cartItems.id, cartItemId))
      .returning();
    return deleted;
  }

  /**
   * Delete all items in a cart.
   */
  async clearCart(cartId: string) {
    return db
      .delete(cartItems)
      .where(eq(cartItems.cartId, cartId));
  }
}

export const cartRepository = new CartRepository();
