import { ConflictError, NotFoundError } from "../domain/errors";
import { isCancellable } from "../domain/order";
import { Order } from "../domain/types";
import { EventPublisher, OrderRepository, ProductRepository } from "./ports";

export class CancelOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly products: ProductRepository,
    private readonly events: EventPublisher,
  ) {}

  async execute(orderId: number): Promise<Order> {
    const order = this.orders.orderById(orderId);
    if (!order) throw new NotFoundError(`Commande ${orderId} introuvable`);
    if (!isCancellable(order)) {
      throw new ConflictError(`La commande ${orderId} ne peut plus etre annulée`);
    }

    const product = this.products.productById(order.productId);
    if (!product) throw new NotFoundError(`Produit ${order.productId} introuvable`);

    const updatedProduct = await this.products.saveProduct({
      ...product,
      stock: product.stock + order.quantity,
    });
    const cancelled = await this.orders.saveOrder({ ...order, status: "cancelled" });

    this.events.publishOrder("order.cancelled", cancelled);
    this.events.publishStock(updatedProduct);
    return cancelled;
  }
}
