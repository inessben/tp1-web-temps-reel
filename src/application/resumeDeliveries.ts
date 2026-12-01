import { DELIVERY_DELAY_MS } from "../domain/order";
import { DeliveryScheduler, OrderRepository } from "./ports";

export class ResumeDeliveries {
  constructor(
    private readonly orders: OrderRepository,
    private readonly scheduler: DeliveryScheduler,
  ) {}

  async execute(): Promise<void> {
    for (const order of this.orders.allOrders()) {
      if (order.status !== "shipped") continue;
      const shippedAt = this.orders.shippedAt(order.id);
      const elapsed = shippedAt ? Date.now() - Date.parse(shippedAt) : 0;
      const remaining = Math.max(0, DELIVERY_DELAY_MS - (Number.isFinite(elapsed) ? elapsed : 0));
      this.scheduler.schedule(order.id, remaining);
    }
  }
}
