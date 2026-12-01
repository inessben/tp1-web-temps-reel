import { Request, Response, Router } from "express";
import { CancelOrder } from "../../application/cancelOrder";
import { CreateOrder } from "../../application/createOrder";
import { Queries } from "../../application/queries";
import { UpdateOrderStatus } from "../../application/updateOrderStatus";
import { ValidationError } from "../../domain/errors";
import { SseHub } from "../events/SseHub";

export type ApiDependencies = {
  queries: Queries;
  createOrder: CreateOrder;
  updateOrderStatus: UpdateOrderStatus;
  cancelOrder: CancelOrder;
  hub: SseHub;
};

function parseId(raw: unknown): number {
  const id = typeof raw === "string" ? Number(raw) : Number.NaN;
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError("Identifiant invalide");
  return id;
}

function parseUserIdFilter(raw: unknown): number | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") throw new ValidationError("userId invalide");
  return parseId(raw);
}

export function createApiRouter(deps: ApiDependencies): Router {
  const { queries, createOrder, updateOrderStatus, cancelOrder, hub } = deps;
  const router = Router();

  router.get("/users", (_req: Request, res: Response) => {
    res.json(queries.listUsers());
  });

  router.get("/users/:id", (req: Request, res: Response) => {
    res.json(queries.getUser(parseId(req.params.id)));
  });

  router.get("/products", (_req: Request, res: Response) => {
    res.json(queries.listProducts());
  });

  router.get("/products/:id", (req: Request, res: Response) => {
    res.json(queries.getProduct(parseId(req.params.id)));
  });

  router.get("/orders", (req: Request, res: Response) => {
    res.json(queries.listOrders(parseUserIdFilter(req.query.userId)));
  });

  router.get("/orders/:id", (req: Request, res: Response) => {
    res.json(queries.getOrder(parseId(req.params.id)));
  });

  router.post("/orders", async (req: Request, res: Response) => {
    res.status(201).json(await createOrder.execute(req.body));
  });

  router.patch("/orders/:id/status", async (req: Request, res: Response) => {
    res.json(await updateOrderStatus.execute(parseId(req.params.id), req.body));
  });

  router.post("/orders/:id/cancel", async (req: Request, res: Response) => {
    res.json(await cancelOrder.execute(parseId(req.params.id)));
  });

  router.get("/events", (req: Request, res: Response) => {
    hub.subscribeAll(req, res);
  });

  router.get("/orders/:id/events", (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    queries.getOrder(id);
    hub.subscribeOrder(req, res, id);
  });

  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Route inconue" });
  });

  return router;
}
