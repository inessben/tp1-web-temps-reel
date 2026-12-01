import { Order, Status } from "./types";

export const DELIVERY_DELAY_MS = 20_000;

const NEXT_STATUS: Record<Status, Status | null> = {
  preparing: "shipped",
  shipped: "delivered",
  delivered: null,
  cancelled: null,
};

const STATUSES: readonly Status[] = ["preparing", "shipped", "delivered", "cancelled"];

export function isStatus(value: string): value is Status {
  return STATUSES.includes(value as Status);
}

export function nextStatus(status: Status): Status | null {
  return NEXT_STATUS[status];
}

export function isFinal(status: Status): boolean {
  return NEXT_STATUS[status] === null;
}

export function isCancellable(order: Order): boolean {
  return order.status === "preparing";
}
