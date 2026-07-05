import { useEffect } from "react";

const visitSessionStorageKey = "av_visit_session_id";
const lastTrackedVisitKey = "av_last_tracked_visit";
const duplicateWindowMs = 1500;

export function useVisitTracking(currentPath) {
  useEffect(() => {
    if (!shouldTrackPath(currentPath)) return;

    const visitSessionId = getVisitSessionId();
    if (!visitSessionId || wasRecentlyTracked(currentPath)) return;

    markRecentlyTracked(currentPath);
    fetch("/api/analytics/visit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        visitSessionId,
        path: currentPath,
        referrer: document.referrer || "",
      }),
      keepalive: true,
    }).catch(() => {});
  }, [currentPath]);
}

function shouldTrackPath(path) {
  return path && path !== "/admin" && !path.startsWith("/admin/");
}

function getVisitSessionId() {
  try {
    const storedVisitSessionId = window.sessionStorage.getItem(visitSessionStorageKey);
    if (storedVisitSessionId) return storedVisitSessionId;

    const visitSessionId = createVisitSessionId();
    window.sessionStorage.setItem(visitSessionStorageKey, visitSessionId);
    return visitSessionId;
  } catch {
    return createVisitSessionId();
  }
}

function createVisitSessionId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function wasRecentlyTracked(path) {
  try {
    const tracked = JSON.parse(window.sessionStorage.getItem(lastTrackedVisitKey) || "{}");
    return tracked.path === path && Date.now() - tracked.at < duplicateWindowMs;
  } catch {
    return false;
  }
}

function markRecentlyTracked(path) {
  try {
    window.sessionStorage.setItem(
      lastTrackedVisitKey,
      JSON.stringify({
        path,
        at: Date.now(),
      }),
    );
  } catch {
    // Tracking must never block navigation.
  }
}
