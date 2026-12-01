import { Request, Response } from "express";
import { EventPublisher, OrderEventName } from "../../application/ports";
import { Order, Product } from "../../domain/types";

const SSE_HEADERS = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

function frame(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export class SseHub implements EventPublisher {
  private readonly allClients = new Set<Response>();
  private readonly orderClients = new Map<number, Set<Response>>();

  subscribeAll(req: Request, res: Response): void {
    this.attach(this.allClients, req, res);
  }

  subscribeOrder(req: Request, res: Response, orderId: number): void {
    let clients = this.orderClients.get(orderId);
    if (!clients) {
      clients = new Set<Response>();
      this.orderClients.set(orderId, clients);
    }
    const set = clients;
    this.attach(set, req, res, () => {
      if (set.size === 0) this.orderClients.delete(orderId);
    });
  }

  clients(): { all: number; orders: number } {
    let orders = 0;
    for (const clients of this.orderClients.values()) orders += clients.size;
    return { all: this.allClients.size, orders };
  }

  publishOrder(event: OrderEventName, order: Order): void {
    const payload = frame(event, order);
    for (const res of this.allClients) res.write(payload);
    for (const res of this.orderClients.get(order.id) ?? []) res.write(payload);
  }

  publishStock(product: Product): void {
    const payload = frame("stock.updated", product);
    for (const res of this.allClients) res.write(payload);
  }

  private attach(set: Set<Response>, req: Request, res: Response, onClose?: () => void): void {
    res.writeHead(200, SSE_HEADERS);
    res.write(": connecté\n\n");
    set.add(res);

    let closed = false;
    const cleanup = (): void => {
      if (closed) return;
      closed = true;
      set.delete(res);
      onClose?.();
    };
    req.on("close", cleanup);
    res.on("close", cleanup);
  }
}
