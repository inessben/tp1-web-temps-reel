import { ConflictError, NotFoundError, ValidationError } from "../domain/errors";
import { Order } from "../domain/types";
import { EventPublisher, OrderRepository, ProductRepository, UserRepository } from "./ports";
import { isPositiveInteger, isRecord } from "./validation";

export class CreateOrder {
  constructor(
    private readonly users: UserRepository,
    private readonly products: ProductRepository,
    private readonly orders: OrderRepository,
    private readonly events: EventPublisher,
  ) {}

  async execute(body: unknown): Promise<Order> {
    if (!isRecord(body)) throw new ValidationError("Corps de requete invalide");

    const { userId, productId, quantity } = body;
    if (!isPositiveInteger(userId)) throw new ValidationError("userId manquant ou invalide");
    if (!isPositiveInteger(productId)) throw new ValidationError("productId manquant ou invalide");
    if (!isPositiveInteger(quantity)) throw new ValidationError("quantity manquante ou invalide");

    const user = this.users.userById(userId);
    if (!user) throw new NotFoundError(`Utilisateur ${userId} introuvable`);

    const product = this.products.productById(productId);
    if (!product) throw new NotFoundError(`Produit ${productId} introuvable`);

    if (product.stock < quantity) {
      throw new ConflictError(`Stock insufisant pour le produit ${product.id}`);
    }

    const updatedProduct = await this.products.saveProduct({
      ...product,
      stock: product.stock - quantity,
    });

    const order = await this.orders.createOrder({
      userId,
      productId,
      quantity,
      status: "preparing",
      createdAt: new Date().toISOString(),
    });

    this.events.publishOrder("order.created", order);
    this.events.publishStock(updatedProduct);
    return order;
  }
}
