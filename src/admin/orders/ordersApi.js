export async function fetchAdminOrders() {
  const response = await fetch("/api/admin/orders");
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Impossible de charger les commandes.");
  }

  return payload;
}
