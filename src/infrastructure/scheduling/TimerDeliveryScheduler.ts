import { DeliveryScheduler } from "../../application/ports";

export class TimerDeliveryScheduler implements DeliveryScheduler {
  private readonly timers = new Map<number, NodeJS.Timeout>();

  constructor(private readonly onDelivery: (orderId: number) => Promise<void>) {}

  schedule(orderId: number, delayMs: number): void {
    this.cancel(orderId);
    const timer = setTimeout(() => {
      this.timers.delete(orderId);
      void this.onDelivery(orderId);
    }, delayMs);
    this.timers.set(orderId, timer);
  }

  cancel(orderId: number): void {
    const timer = this.timers.get(orderId);
    if (!timer) return;
    clearTimeout(timer);
    this.timers.delete(orderId);
  }
}
