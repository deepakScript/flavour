import { db, eq, desc } from "@repo/database";
import { orders, orderItems } from "@repo/database/schema";
import type { NewOrder, NewOrderItem } from "@repo/database/schema";

export class OrderRepository {
  /**
   * Find an order by ID along with its items.
   */
  async findById(orderId: string) {
    const order = await db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: {
        items: true,
      },
    });
    return order;
  }

  /**
   * Find all orders belonging to a user, sorted by newest first.
   */
  async findAllByUserId(userId: string) {
    const userOrders = await db.query.orders.findMany({
      where: eq(orders.userId, userId),
      with: {
        items: true,
      },
      orderBy: desc(orders.createdAt),
    });
    return userOrders;
  }

  /**
   * Create a new Order and its associated OrderItems inside a SQL transaction.
   */
  async create(orderData: Omit<NewOrder, "id" | "createdAt" | "updatedAt">, items: Omit<NewOrderItem, "id" | "orderId">[]) {
    return db.transaction(async (tx) => {
      // 1. Insert the order
      const [newOrder] = await tx
        .insert(orders)
        .values({
          userId: orderData.userId,
          restaurantId: orderData.restaurantId,
          totalAmount: orderData.totalAmount,
          deliveryAddress: orderData.deliveryAddress,
          status: orderData.status ?? "pending",
          paymentStatus: orderData.paymentStatus ?? "pending",
        })
        .returning();

      // 2. Insert all items referenced to the new order
      const itemsToInsert = items.map((item) => ({
        orderId: newOrder.id,
        menuItemId: item.menuItemId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      }));

      const newItems = await tx
        .insert(orderItems)
        .values(itemsToInsert)
        .returning();

      return {
        ...newOrder,
        items: newItems,
      };
    });
  }

  /**
   * Update the status of an order.
   */
  async updateStatus(orderId: string, status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled") {
    const [updated] = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
    return updated;
  }

  /**
   * Update the payment status of an order.
   */
  async updatePaymentStatus(orderId: string, paymentStatus: "pending" | "paid" | "failed") {
    const [updated] = await db
      .update(orders)
      .set({ paymentStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();
    return updated;
  }
}

export const orderRepository = new OrderRepository();
