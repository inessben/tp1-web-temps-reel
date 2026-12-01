import { NotFoundError } from "../domain/errors";
import { Order, Product, User } from "../domain/types";
import { OrderRepository, ProductRepository, UserRepository } from "./ports";

export class Queries {
  constructor(
    private readonly users: UserRepository,
    private readonly products: ProductRepository,
    private readonly orders: OrderRepository,
  ) {}

  listUsers(): User[] {
    return this.users.allUsers();
  }

  getUser(id: number): User {
    const user = this.users.userById(id);
    if (!user) throw new NotFoundError(`Utilisateur ${id} introuvable`);
    return user;
  }

  listProducts(): Product[] {
    return this.products.allProducts();
  }

  getProduct(id: number): Product {
    const product = this.products.productById(id);
    if (!product) throw new NotFoundError(`Produit ${id} introuvable`);
    return product;
  }

  listOrders(userId?: number): Order[] {
    const orders = this.orders.allOrders();
    return userId === undefined ? orders : orders.filter((order) => order.userId === userId);
  }

  getOrder(id: number): Order {
    const order = this.orders.orderById(id);
    if (!order) throw new NotFoundError(`Commande ${id} introuvable`);
    return order;
  }
}
