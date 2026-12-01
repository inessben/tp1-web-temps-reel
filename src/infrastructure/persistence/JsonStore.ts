import { Config, JsonDB } from "node-json-db";
import { OrderRepository, ProductRepository, UserRepository } from "../../application/ports";
import { Order, Product, User } from "../../domain/types";

type Database = {
  users: User[];
  products: Product[];
  orders: Order[];
  nextOrderId: number;
  shippedAt: Record<string, string>;
};

const SEED: Database = {
  users: [
    { id: 1, name: "Alice Martin", username: "alice", email: "alice@example.com" },
    { id: 2, name: "Bruno Petit", username: "bruno", email: "bruno@example.com" },
  ],
  products: [
    { id: 1, name: "Clavier mécanique", stock: 5 },
    { id: 2, name: "Souris sans fil", stock: 8 },
    { id: 3, name: "Écran 27 pouces", stock: 3 },
  ],
  orders: [],
  nextOrderId: 1,
  shippedAt: {},
};

function isDatabase(value: unknown): value is Database {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Partial<Database>;
  return (
    Array.isArray(data.users) &&
    Array.isArray(data.products) &&
    Array.isArray(data.orders) &&
    typeof data.nextOrderId === "number"
  );
}

export class JsonStore implements UserRepository, ProductRepository, OrderRepository {
  private constructor(
    private readonly db: JsonDB,
    private data: Database,
  ) {}

  static async open(path: string = process.env.DB_PATH ?? "data/db"): Promise<JsonStore> {
    const db = new JsonDB(new Config(path, true, true, "/"));
    try {
      const data: unknown = await db.getData("/");
      if (isDatabase(data)) return new JsonStore(db, { ...data, shippedAt: data.shippedAt ?? {} });
    } catch {}
    const store = new JsonStore(db, structuredClone(SEED));
    await store.persist();
    return store;
  }

  private async persist(): Promise<void> {
    await this.db.push("/", this.data);
  }

  allUsers(): User[] {
    return this.data.users;
  }

  userById(id: number): User | undefined {
    return this.data.users.find((user) => user.id === id);
  }

  allProducts(): Product[] {
    return this.data.products;
  }

  productById(id: number): Product | undefined {
    return this.data.products.find((product) => product.id === id);
  }

  async saveProduct(product: Product): Promise<Product> {
    const index = this.data.products.findIndex((item) => item.id === product.id);
    if (index === -1) throw new Error(`Produit ${product.id} introuvable`);
    this.data.products[index] = product;
    await this.persist();
    return product;
  }

  allOrders(): Order[] {
    return this.data.orders;
  }

  orderById(id: number): Order | undefined {
    return this.data.orders.find((order) => order.id === id);
  }

  async createOrder(order: Omit<Order, "id">): Promise<Order> {
    const created: Order = { ...order, id: this.data.nextOrderId };
    this.data.nextOrderId += 1;
    this.data.orders.push(created);
    await this.persist();
    return created;
  }

  async saveOrder(order: Order): Promise<Order> {
    const index = this.data.orders.findIndex((item) => item.id === order.id);
    if (index === -1) throw new Error(`Commande ${order.id} introuvable`);
    this.data.orders[index] = order;
    await this.persist();
    return order;
  }

  shippedAt(orderId: number): string | undefined {
    return this.data.shippedAt[String(orderId)];
  }

  async setShippedAt(orderId: number, isoDate: string | null): Promise<void> {
    if (isoDate === null) delete this.data.shippedAt[String(orderId)];
    else this.data.shippedAt[String(orderId)] = isoDate;
    await this.persist();
  }
}
