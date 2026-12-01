import path from "node:path";
import express, { NextFunction, Request, Response } from "express";
import { CancelOrder } from "./application/cancelOrder";
import { CreateOrder } from "./application/createOrder";
import { DeliverOrder } from "./application/deliverOrder";
import { Queries } from "./application/queries";
import { ResumeDeliveries } from "./application/resumeDeliveries";
import { UpdateOrderStatus } from "./application/updateOrderStatus";
import { AppError } from "./domain/errors";
import { SseHub } from "./infrastructure/events/SseHub";
import { createApiRouter } from "./infrastructure/http/routes";
import { JsonStore } from "./infrastructure/persistence/JsonStore";
import { TimerDeliveryScheduler } from "./infrastructure/scheduling/TimerDeliveryScheduler";

const PORT = Number(process.env.PORT ?? 3000);

function isJsonSyntaxError(error: unknown): boolean {
  return error instanceof SyntaxError && (error as { status?: number }).status === 400;
}

function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof AppError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (isJsonSyntaxError(error)) {
    res.status(400).json({ error: "Json invalide" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Erreur interne" });
}

async function main(): Promise<void> {
  const store = await JsonStore.open();
  const hub = new SseHub();

  const deliverOrder = new DeliverOrder(store, hub);
  const scheduler = new TimerDeliveryScheduler((orderId) => deliverOrder.execute(orderId));
  const queries = new Queries(store, store, store);
  const createOrder = new CreateOrder(store, store, store, hub);
  const updateOrderStatus = new UpdateOrderStatus(store, hub, scheduler);
  const cancelOrder = new CancelOrder(store, store, hub);

  await new ResumeDeliveries(store, scheduler).execute();

  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "..", "public")));
  app.use(
    "/api",
    createApiRouter({ queries, createOrder, updateOrderStatus, cancelOrder, hub }),
  );
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`Serveur sur http://localhost:${PORT}`);
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
