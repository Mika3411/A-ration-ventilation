import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Mail,
  MapPin,
  Phone,
  Search,
  ShoppingBag,
  UserRound,
} from "lucide-react";

import { formatEuroTtc, withTaxLabel } from "../../utils/format.js";
import { formatAdminDate } from "../utils/format.js";
import { normalizeAdminSearchValue } from "../utils/search.js";
import { fetchAdminOrders } from "./ordersApi.js";

export function AdminOrdersManager() {
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) || null;
  const selectedOrderAddressLines = selectedOrder
    ? getAddressLines(selectedOrder.shippingAddress)
    : [];

  const filteredOrders = useMemo(() => {
    const normalizedQuery = normalizeAdminSearchValue(query.trim());
    if (!normalizedQuery) return orders;

    return orders.filter((order) =>
      normalizeAdminSearchValue(
        [
          order.id,
          order.customerName,
          order.customerCompany,
          order.customerEmail,
          order.customerPhone,
          order.shippingName,
          order.shippingAddress,
          order.total,
          order.status,
          order.paymentStatus,
          order.stripeInvoiceId,
          getOrderStatusLabel(order),
          getOrderItemsLabel(order),
        ].join(" "),
      ).includes(normalizedQuery),
    );
  }, [orders, query]);

  const ordersSummary = useMemo(
    () =>
      orders.reduce(
        (summary, order) => ({
          paidCount: summary.paidCount + (order.paymentStatus === "paid" ? 1 : 0),
          total: summary.total + (order.amountTotal || 0),
        }),
        { paidCount: 0, total: 0 },
      ),
    [orders],
  );

  useEffect(() => {
    let alive = true;

    async function loadOrders() {
      setStatus("loading");
      setMessage("");

      try {
        const payload = await fetchAdminOrders();

        if (!alive) return;

        const loadedOrders = Array.isArray(payload.orders) ? payload.orders : [];
        setOrders(loadedOrders);
        setSelectedOrderId((currentId) => currentId || loadedOrders[0]?.id || "");
        setStatus("ready");
      } catch (error) {
        if (!alive) return;
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "Impossible de charger les commandes.");
      }
    }

    loadOrders();
    return () => {
      alive = false;
    };
  }, []);

  function selectOrder(order) {
    setSelectedOrderId(order.id);
    setMessage("");
  }

  return (
    <section className="admin-orders-panel" aria-label="Gestion des commandes">
      <div className="admin-members-head admin-orders-head">
        <div>
          <span>Ventes</span>
          <h2>Toutes les commandes</h2>
        </div>
        <label className="admin-member-search">
          <Search size={18} />
          <span className="sr-only">Rechercher une commande</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher une commande..."
          />
        </label>
      </div>

      {message && <p className="form-error">{message}</p>}

      <div className="admin-orders-shell">
        <aside className="admin-order-list" aria-label="Commandes enregistrées">
          {status === "loading" && <p className="admin-empty-state">Chargement des commandes...</p>}
          {status === "error" && !orders.length && (
            <p className="admin-empty-state">
              Impossible de charger les commandes. Vérifiez que la base Render Postgres est configurée.
            </p>
          )}
          {status !== "loading" && status !== "error" && !orders.length && (
            <p className="admin-empty-state">Aucune commande enregistrée pour le moment.</p>
          )}
          {status !== "loading" &&
            filteredOrders.map((order) => (
              <button
                className={selectedOrderId === order.id ? "is-selected" : ""}
                type="button"
                key={order.id}
                onClick={() => selectOrder(order)}
              >
                <span className="admin-order-icon" aria-hidden="true">
                  <ShoppingBag size={20} />
                </span>
                <span>
                  <strong>{withTaxLabel(order.total)}</strong>
                  <small>{getOrderCustomerLabel(order)}</small>
                </span>
                <em>{getOrderStatusLabel(order)}</em>
              </button>
            ))}
          {status !== "loading" && orders.length > 0 && filteredOrders.length === 0 && (
            <p className="admin-empty-state">Aucune commande ne correspond à cette recherche.</p>
          )}
        </aside>

        <div className="admin-order-detail">
          {!selectedOrder && status !== "loading" && (
            <p className="admin-empty-state">Sélectionnez une commande pour voir ses informations.</p>
          )}
          {selectedOrder && (
            <>
              <div className="admin-order-summary">
                <span className="admin-order-icon admin-order-icon-large" aria-hidden="true">
                  <ClipboardList size={26} />
                </span>
                <div>
                  <span>Commande</span>
                  <h2>{selectedOrder.id}</h2>
                  <p>{getOrderCustomerLabel(selectedOrder)}</p>
                </div>
              </div>

              <div className="admin-member-stats admin-order-stats">
                <article>
                  <ShoppingBag size={22} />
                  <span>Total TTC</span>
                  <strong>{withTaxLabel(selectedOrder.total)}</strong>
                </article>
                <article>
                  <CheckCircle2 size={22} />
                  <span>Statut</span>
                  <strong>{getOrderStatusLabel(selectedOrder)}</strong>
                </article>
                <article>
                  <CalendarClock size={22} />
                  <span>Date</span>
                  <strong>{formatAdminDate(selectedOrder.createdAt)}</strong>
                </article>
                <article>
                  <Bell size={22} />
                  <span>Email vendeur</span>
                  <strong>
                    {selectedOrder.sellerNotificationSentAt ? "Envoyé" : "Non envoyé"}
                  </strong>
                </article>
              </div>

              <section className="admin-order-customer" aria-label="Client de la commande">
                <div className="admin-category-head">
                  <div>
                    <span>Client</span>
                    <h2>Coordonnées</h2>
                  </div>
                </div>
                <div className="admin-order-customer-grid">
                  <article>
                    <UserRound size={20} />
                    <span>{selectedOrder.customerName || "Nom non renseigné"}</span>
                  </article>
                  <article>
                    <Mail size={20} />
                    <span>{selectedOrder.customerEmail || "Email non renseigné"}</span>
                  </article>
                  <article>
                    <Phone size={20} />
                    <span>{selectedOrder.customerPhone || "Téléphone non renseigné"}</span>
                  </article>
                  {selectedOrder.customerCompany && (
                    <article>
                      <ClipboardList size={20} />
                      <span>{selectedOrder.customerCompany}</span>
                    </article>
                  )}
                </div>
              </section>

              <section className="admin-order-customer" aria-label="Adresse de livraison">
                <div className="admin-category-head">
                  <div>
                    <span>Livraison</span>
                    <h2>Adresse</h2>
                  </div>
                </div>
                <article className="admin-order-address-card">
                  <MapPin size={20} />
                  <div>
                    {selectedOrder.shippingName && <strong>{selectedOrder.shippingName}</strong>}
                    {selectedOrderAddressLines.length > 0 ? (
                      selectedOrderAddressLines.map((line, index) => (
                        <span key={`${index}-${line}`}>{line}</span>
                      ))
                    ) : (
                      <span>Adresse de livraison non renseignée</span>
                    )}
                  </div>
                </article>
              </section>

              <section className="admin-member-orders admin-order-items" aria-label="Articles commandés">
                <div className="admin-category-head">
                  <div>
                    <span>{getOrderItemsCountLabel(selectedOrder)}</span>
                    <h2>Articles</h2>
                  </div>
                  {(selectedOrder.invoicePdfUrl || selectedOrder.invoiceUrl) && (
                    <a
                      className="admin-invoice-link"
                      href={selectedOrder.invoicePdfUrl || selectedOrder.invoiceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText size={14} />
                      Facture
                    </a>
                  )}
                  {!selectedOrder.invoicePdfUrl && !selectedOrder.invoiceUrl && (
                    <span className="admin-order-missing-invoice">Facture non disponible</span>
                  )}
                </div>
                {Array.isArray(selectedOrder.items) && selectedOrder.items.length > 0 ? (
                  <ul>
                    {selectedOrder.items.map((item) => (
                      <li key={`${selectedOrder.id}-${item.slug}-${item.quantity}`}>
                        <div>
                          <strong>{getOrderItemTotal(item)}</strong>
                          <span>{item.name || item.slug || "Produit"}</span>
                        </div>
                        <div>
                          <span>Qté {item.quantity || 0}</span>
                          <small>{item.category || item.slug || "Référence non renseignée"}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="admin-empty-state">Aucun article enregistré pour cette commande.</p>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      <div className="admin-orders-kpis" aria-label="Synthèse commandes">
        <article>
          <span>Commandes</span>
          <strong>{orders.length}</strong>
        </article>
        <article>
          <span>Payées</span>
          <strong>{ordersSummary.paidCount}</strong>
        </article>
        <article>
          <span>Total TTC</span>
          <strong>{formatEuroTtc(ordersSummary.total)}</strong>
        </article>
      </div>
    </section>
  );
}

function getOrderCustomerLabel(order) {
  return order.customerName || order.customerCompany || order.customerEmail || "Client non renseigné";
}

function getOrderStatusLabel(order) {
  if (order.paymentStatus === "paid") return "Payée";
  if (order.paymentStatus === "unpaid") return "Non payée";
  if (order.status === "pending") return "En attente";
  if (order.status === "completed") return "Terminée";
  if (order.status) return order.status;
  return "Statut inconnu";
}

function getOrderItemsLabel(order) {
  if (!Array.isArray(order.items)) return "";
  return order.items.map((item) => [item.name, item.slug, item.category].join(" ")).join(" ");
}

function getAddressLines(address) {
  return String(address || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function getOrderItemsCount(order) {
  if (!Array.isArray(order.items)) return 0;
  return order.items.reduce((total, item) => total + (Number.parseInt(item.quantity, 10) || 0), 0);
}

function getOrderItemsCountLabel(order) {
  const count = getOrderItemsCount(order);
  return `${count} article${count > 1 ? "s" : ""}`;
}

function getOrderItemTotal(item) {
  const lineTotal = Number.parseInt(item.lineTotal, 10);
  if (Number.isInteger(lineTotal)) return formatEuroTtc(lineTotal);

  const amount = Number.parseInt(item.amount, 10);
  const quantity = Number.parseInt(item.quantity, 10) || 0;
  return Number.isInteger(amount) ? formatEuroTtc(amount * quantity) : "Non renseigné";
}
