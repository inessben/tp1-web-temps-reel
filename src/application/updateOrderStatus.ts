import { ConflictError, NotFoundError, ValidationError } from "../domain/errors";
import { DELIVERY_DELAY_MS, isFinal, isStatus, nextStatus } from "../domain/order";
import { Order } from "../domain/types";
import { DeliveryScheduler, EventPublisher, OrderRepository } from "./ports";
import { isRecord } from "./validation";

export class UpdateOrderStatus {
  constructor(
    private readonly orders: OrderRepository,
    private readonly events: EventPublisher,
    private readonly scheduler: DeliveryScheduler,
  ) {}

  async execute(orderId: number, body: unknown): Promise<Order> {
    if (!isRecord(body) || typeof body.status !== "string") {
      throw new ValidationError("status manquant ou invalide");
    }
    const target = body.status;
    if (!isStatus(target)) throw new ValidationError("status inconnu");
    if (target === "cancelled") {
      throw new ValidationError("Utiliser POST /api/orders/:id/cancel pour annuler");
    }

    const order = this.orders.orderById(orderId);
    if (!order) throw new NotFoundError(`Commande ${orderId} introuvable`);

    if (isFinal(order.status)) {
      throw new ConflictError(`La commande ${orderId} est deja ${order.status}`);
    }
    if (nextStatus(order.status) !== target) {
      throw new ConflictError(`Transition ${order.status} -> ${target} interdite`);
    }

    const updated = await this.orders.saveOrder({ ...order, status: target });
    this.events.publishOrder("order.updated", updated);

    if (updated.status === "shipped") {
      await this.orders.setShippedAt(updated.id, new Date().toISOString());
      this.scheduler.schedule(updated.id, DELIVERY_DELAY_MS);
    }
    return updated;
  }
}
