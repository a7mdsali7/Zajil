"use client";

import { useEffect } from "react";

export function VisitBeacon() {
  useEffect(() => {
    try {
      const path = window.location.pathname;
      if (path.startsWith("/admin")) return;
      if (sessionStorage.getItem("zajil-visit-counted")) return;
      sessionStorage.setItem("zajil-visit-counted", "1");
      fetch("/api/visit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path }),
        keepalive: true,
      }).catch(() => {});
    } catch {}
  }, []);
  return null;
}
