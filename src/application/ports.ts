import { Order, Product, User } from "../domain/types";

export type OrderEventName = "order.created" | "order.updated" | "order.cancelled";

export interface UserRepository {
  allUsers(): User[];
  userById(id: number): User | undefined;
}

export interface ProductRepository {
  allProducts(): Product[];
  productById(id: number): Product | undefined;
  saveProduct(product: Product): Promise<Product>;
}

export interface OrderRepository {
  allOrders(): Order[];
  orderById(id: number): Order | undefined;
  createOrder(order: Omit<Order, "id">): Promise<Order>;
  saveOrder(order: Order): Promise<Order>;
  shippedAt(orderId: number): string | undefined;
  setShippedAt(orderId: number, isoDate: string | null): Promise<void>;
}

export interface EventPublisher {
  publishOrder(event: OrderEventName, order: Order): void;
  publishStock(product: Product): void;
}

export interface DeliveryScheduler {
  schedule(orderId: number, delayMs: number): void;
  cancel(orderId: number): void;
}
