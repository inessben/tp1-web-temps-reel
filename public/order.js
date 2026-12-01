const STATUS_LABELS = {
  preparing: "en preparation",
  shipped: "expédiée",
  delivered: "livrée",
  cancelled: "annulée",
};

const orderId = Number(new URLSearchParams(window.location.search).get("id"));

function text(id, value) {
  document.getElementById(id).textContent = value;
}

function showOrder(order) {
  text("order-id", order.id);
  text("status", STATUS_LABELS[order.status]);
  text("quantity", order.quantity);
  text("created-at", order.createdAt);
}

async function init() {
  if (!Number.isInteger(orderId) || orderId <= 0) {
    text("connection", "Identifiant de commande invalide.");
    return;
  }

  const response = await fetch(`/api/orders/${orderId}`);
  if (!response.ok) {
    text("connection", "Commande introuvable.");
    return;
  }
  const order = await response.json();
  showOrder(order);

  const product = await fetch(`/api/products/${order.productId}`).then((r) => r.json());
  text("product", product.name);

  const source = new EventSource(`/api/orders/${orderId}/events`);
  const onOrderEvent = (event) => showOrder(JSON.parse(event.data));

  source.addEventListener("order.created", onOrderEvent);
  source.addEventListener("order.updated", onOrderEvent);
  source.addEventListener("order.cancelled", onOrderEvent);
  source.addEventListener("open", () => text("connection", "Mise a jour en direct active."));
  source.addEventListener("error", () => text("connection", "Connexion interrompu, reconnexion…"));
}

init().catch((error) => text("connection", error.message));
