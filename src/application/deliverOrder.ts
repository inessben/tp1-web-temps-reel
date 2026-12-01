import { EventPublisher, OrderRepository } from "./ports";

export class DeliverOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly events: EventPublisher,
  ) {}

  async execute(orderId: number): Promise<void> {
    const order = this.orders.orderById(orderId);
    if (!order || order.status !== "shipped") return;

    const delivered = await this.orders.saveOrder({ ...order, status: "delivered" });
    await this.orders.setShippedAt(orderId, null);
    this.events.publishOrder("order.updated", delivered);
  }
}
