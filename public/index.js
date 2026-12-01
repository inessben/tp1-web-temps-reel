const STATUS_LABELS = {
  preparing: "en préparation",
  shipped: "expédiée",
  delivered: "livrée",
  cancelled: "annulée",
};

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Requête ${url} échouée (${response.status})`);
  return response.json();
}

function text(id, value) {
  document.getElementById(id).textContent = value;
}

function renderProducts(products) {
  const list = document.getElementById("products");
  list.replaceChildren();
  for (const product of products) {
    const item = document.createElement("li");
    item.textContent = `${product.name} — stock : ${product.stock}`;
    list.append(item);
  }
}

function renderOrders(orders) {
  const list = document.getElementById("orders");
  list.replaceChildren();
  for (const order of orders) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `/order.html?id=${order.id}`;
    link.textContent = "suivre";
    item.textContent = `Commande ${order.id} — ${STATUS_LABELS[order.status]} (produit ${order.productId}, quantité ${order.quantity}) `;
    item.append(link);
    list.append(item);
  }
}

function fillSelect(select, items, label) {
  select.replaceChildren();
  for (const item of items) {
    const option = document.createElement("option");
    option.value = String(item.id);
    option.textContent = `${label} ${item.id} — ${item.name}`;
    select.append(option);
  }
}

async function refresh() {
  const [users, products, orders] = await Promise.all([
    getJson("/api/users"),
    getJson("/api/products"),
    getJson("/api/orders"),
  ]);
  fillSelect(document.getElementById("user-select"), users, "Client");
  fillSelect(document.getElementById("product-select"), products, "Produit");
  renderProducts(products);
  renderOrders(orders);
}

document.getElementById("order-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = {
    userId: Number(document.getElementById("user-select").value),
    productId: Number(document.getElementById("product-select").value),
    quantity: Number(document.getElementById("quantity").value),
  };
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  text("message", response.ok ? `Commande ${data.id} crée.` : `Refus : ${data.error}`);
  await refresh();
});

refresh().catch((error) => text("message", error.message));
