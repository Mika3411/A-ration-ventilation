export async function fetchAdminAnalytics() {
  const response = await fetch("/api/admin/analytics");
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Impossible de charger les analytics.");
  }

  return payload;
}
