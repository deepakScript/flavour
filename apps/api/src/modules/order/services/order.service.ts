import { orderRepository, OrderRepository } from "../repositories/order.repository.js";
import { cartService } from "../../cart/services/cart.service.js";
import { MenuItemModel } from "../../restaurant/models/menuItem.model.js";
import { publishOrderCreated } from "../rabbitmq/rabbitmq.js";
import { ApiError } from "../../../common/ApiError.js";
import { logger } from "@repo/logger/api";

export class OrderService {
  constructor(private readonly repository: OrderRepository = orderRepository) {}

  /**
   * Place an order using the items in the user's active cart.
   */
  async createOrder(userId: string, deliveryAddress: string) {
    if (!deliveryAddress || deliveryAddress.trim() === "") {
      throw ApiError.badRequest("Delivery address is required to place an order.");
    }

    // 1. Fetch populated cart
    const cart = await cartService.getCart(userId);
    if (!cart.items || cart.items.length === 0) {
      throw ApiError.badRequest("Your cart is empty. Add items to cart before checkout.");
    }

    // 2. Fetch the first item to determine the restaurantId
    // In our system, all cart items must belong to the same restaurant.
    const firstCartItem = cart.items[0];
    const menuItemInfo = await MenuItemModel.findById(firstCartItem.menuItemId).lean();
    if (!menuItemInfo) {
      throw ApiError.badRequest("Invalid menu items in your cart.");
    }
    const restaurantId = menuItemInfo.restaurantId.toString();

    // 3. Prepare order details and transaction insert
    const orderData = {
      userId,
      restaurantId,
      totalAmount: String(cart.totalAmount),
      status: "pending" as const,
      paymentStatus: "pending" as const,
      deliveryAddress,
    };

    const itemsToInsert = cart.items.map((item) => ({
      menuItemId: item.menuItemId,
      name: item.name,
      price: String(item.price),
      quantity: item.quantity,
    }));

    const newOrder = await this.repository.create(orderData, itemsToInsert);
    logger.info("Order placed successfully inside PostgreSQL", { orderId: newOrder.id });

    // 4. Clear the active cart
    await cartService.clearCart(userId);

    // 5. Publish event to RabbitMQ Fanout Exchange (synchronous, non-blocking write to channel buffer)
    try {
      publishOrderCreated({
        orderId: newOrder.id,
        userId: newOrder.userId,
        restaurantId: newOrder.restaurantId,
        totalAmount: newOrder.totalAmount,
        deliveryAddress: newOrder.deliveryAddress,
        items: newOrder.items,
      });
    } catch (err) {
      logger.error("Failed to publish order event to RabbitMQ", { error: err });
    }

    return newOrder;
  }

  /**
   * Get all orders of a user.
   */
  async getOrders(userId: string) {
    return this.repository.findAllByUserId(userId);
  }

  /**
   * Get detail of a specific order.
   */
  async getOrderById(userId: string, orderId: string) {
    const order = await this.repository.findById(orderId);
    
    if (!order) {
      throw ApiError.notFound("Order");
    }

    // Access control check
    if (order.userId !== userId) {
      throw ApiError.forbidden("You do not have permission to view this order.");
    }

    return order;
  }

  /**
   * Cancel a pending or confirmed order.
   */
  async cancelOrder(userId: string, orderId: string) {
    const order = await this.getOrderById(userId, orderId);

    // Validate cancellable states
    if (order.status !== "pending" && order.status !== "confirmed") {
      throw ApiError.badRequest(
        `This order cannot be cancelled because it is already in "${order.status}" status.`
      );
    }

    const updatedOrder = await this.repository.updateStatus(orderId, "cancelled");
    logger.info("Order cancelled successfully", { orderId, userId });

    return updatedOrder;
  }
}

export const orderService = new OrderService();
