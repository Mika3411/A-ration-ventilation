import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  Eye,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";

import { withTaxLabel } from "../../utils/format.js";
import { fetchAdminAnalytics } from "./analyticsApi.js";
import "./AdminAnalytics.css";

const emptyAnalytics = {
  summary: {
    orderCount: 0,
    paidOrderCount: 0,
    revenueTotal: 0,
    revenueTotalLabel: "0 €",
    averageOrderValueLabel: "0 €",
    paidOrders30Days: 0,
    revenue30Days: 0,
    revenue30DaysLabel: "0 €",
    pendingNotificationCount: 0,
    memberCount: 0,
    newMembers30Days: 0,
    productCount: 0,
    activeProductCount: 0,
    visitCount: 0,
    visitCount30Days: 0,
    pageViewCount: 0,
    pageViewCount30Days: 0,
  },
  dailySales: [],
  topProducts: [],
  categorySales: [],
};

export function AdminAnalyticsManager() {
  const [analytics, setAnalytics] = useState(emptyAnalytics);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadAnalytics() {
      setStatus("loading");
      setMessage("");

      try {
        const payload = await fetchAdminAnalytics();

        if (!alive) return;

        setAnalytics(normalizeAnalyticsPayload(payload.analytics));
        setStatus("ready");
      } catch (error) {
        if (!alive) return;
        setStatus("error");
        setMessage(
          error instanceof Error ? error.message : "Impossible de charger les analytics.",
        );
      }
    }

    loadAnalytics();
    return () => {
      alive = false;
    };
  }, []);

  const maxDailyRevenue = useMemo(
    () =>
      analytics.dailySales.reduce(
        (maxRevenue, day) => Math.max(maxRevenue, day.revenue || 0),
        0,
      ),
    [analytics.dailySales],
  );

  const maxProductRevenue = useMemo(
    () =>
      analytics.topProducts.reduce(
        (maxRevenue, product) => Math.max(maxRevenue, product.revenue || 0),
        0,
      ),
    [analytics.topProducts],
  );

  const maxCategoryRevenue = useMemo(
    () =>
      analytics.categorySales.reduce(
        (maxRevenue, category) => Math.max(maxRevenue, category.revenue || 0),
        0,
      ),
    [analytics.categorySales],
  );

  const summary = analytics.summary;

  return (
    <section className="admin-analytics-panel" aria-label="Analytics de la boutique">
      <div className="admin-members-head admin-analytics-head">
        <div>
          <span>Performance</span>
          <h2>Analytics boutique</h2>
        </div>
        <div className="admin-analytics-period">
          <CalendarDays size={18} />
          <span>Vue synthétique</span>
          <strong>14 derniers jours</strong>
        </div>
      </div>

      {message && <p className="form-error">{message}</p>}
      {status === "loading" && (
        <p className="admin-empty-state">Chargement des analytics...</p>
      )}
      {status === "error" && (
        <p className="admin-empty-state">
          Impossible de charger les analytics. Vérifiez que la base Render Postgres est configurée.
        </p>
      )}

      <div className="admin-analytics-kpis" aria-label="Indicateurs clés">
        <article>
          <Eye size={22} />
          <span>Visites</span>
          <strong>{summary.visitCount}</strong>
          <small>
            {summary.visitCount30Days} sur 30 jours · {summary.pageViewCount} pages vues
          </small>
        </article>
        <article>
          <TrendingUp size={22} />
          <span>Chiffre d'affaires</span>
          <strong>{withTaxLabel(summary.revenueTotalLabel)}</strong>
          <small>{withTaxLabel(summary.revenue30DaysLabel)} sur 30 jours</small>
        </article>
        <article>
          <ReceiptText size={22} />
          <span>Commandes payées</span>
          <strong>{summary.paidOrderCount}</strong>
          <small>{summary.orderCount} commandes au total</small>
        </article>
        <article>
          <ShoppingBag size={22} />
          <span>Panier moyen</span>
          <strong>{withTaxLabel(summary.averageOrderValueLabel)}</strong>
          <small>{summary.paidOrders30Days} commandes sur 30 jours</small>
        </article>
        <article>
          <Users size={22} />
          <span>Membres</span>
          <strong>{summary.memberCount}</strong>
          <small>{summary.newMembers30Days} nouveaux sur 30 jours</small>
        </article>
        <article>
          <PackageCheck size={22} />
          <span>Produits actifs</span>
          <strong>{summary.activeProductCount}</strong>
          <small>{summary.productCount} produits au catalogue</small>
        </article>
        <article>
          <Bell size={22} />
          <span>Notifications à suivre</span>
          <strong>{summary.pendingNotificationCount}</strong>
          <small>commandes payées sans email vendeur</small>
        </article>
      </div>

      <div className="admin-analytics-grid">
        <section className="admin-analytics-card admin-analytics-card-wide">
          <div className="admin-category-head">
            <div>
              <span>Ventes</span>
              <h2>Revenus journaliers</h2>
            </div>
            <BarChart3 size={22} />
          </div>
          {analytics.dailySales.length > 0 ? (
            <div className="admin-analytics-chart" aria-label="Revenus des 14 derniers jours">
              {analytics.dailySales.map((day) => (
                <div key={day.date} className="admin-analytics-day">
                  <span
                    style={{
                      height: `${getBarHeight(day.revenue, maxDailyRevenue)}%`,
                    }}
                    title={`${formatAnalyticsDate(day.date)} - ${withTaxLabel(day.revenueLabel)}`}
                  />
                  <small>{formatShortDate(day.date)}</small>
                </div>
              ))}
            </div>
          ) : (
            <p className="admin-empty-state">Aucune donnée de vente disponible.</p>
          )}
        </section>

        <section className="admin-analytics-card">
          <div className="admin-category-head">
            <div>
              <span>Produits</span>
              <h2>Meilleures ventes</h2>
            </div>
            <Activity size={22} />
          </div>
          <AnalyticsBreakdownList
            emptyLabel="Aucun produit vendu pour le moment."
            items={analytics.topProducts}
            maxRevenue={maxProductRevenue}
            nameKey="name"
          />
        </section>

        <section className="admin-analytics-card">
          <div className="admin-category-head">
            <div>
              <span>Catégories</span>
              <h2>Répartition</h2>
            </div>
            <PackageCheck size={22} />
          </div>
          <AnalyticsBreakdownList
            emptyLabel="Aucune catégorie vendue pour le moment."
            items={analytics.categorySales}
            maxRevenue={maxCategoryRevenue}
            nameKey="category"
          />
        </section>
      </div>
    </section>
  );
}

function AnalyticsBreakdownList({ emptyLabel, items, maxRevenue, nameKey }) {
  if (!items.length) {
    return <p className="admin-empty-state">{emptyLabel}</p>;
  }

  return (
    <ul className="admin-analytics-list">
      {items.map((item) => (
        <li key={`${item[nameKey]}-${item.revenue}`}>
          <div>
            <strong>{item[nameKey]}</strong>
            <span>
              {item.quantity} article{item.quantity > 1 ? "s" : ""} · {withTaxLabel(item.revenueLabel)}
            </span>
          </div>
          <em style={{ width: `${getProgressWidth(item.revenue, maxRevenue)}%` }} />
        </li>
      ))}
    </ul>
  );
}

function normalizeAnalyticsPayload(payload) {
  if (!payload || typeof payload !== "object") return emptyAnalytics;

  return {
    summary: {
      ...emptyAnalytics.summary,
      ...(payload.summary || {}),
    },
    dailySales: Array.isArray(payload.dailySales) ? payload.dailySales : [],
    topProducts: Array.isArray(payload.topProducts) ? payload.topProducts : [],
    categorySales: Array.isArray(payload.categorySales) ? payload.categorySales : [],
  };
}

function getBarHeight(revenue, maxRevenue) {
  if (!maxRevenue) return 8;
  return Math.max(8, Math.round((revenue / maxRevenue) * 100));
}

function getProgressWidth(revenue, maxRevenue) {
  if (!maxRevenue) return 4;
  return Math.max(4, Math.round((revenue / maxRevenue) * 100));
}

function formatShortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function formatAnalyticsDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
