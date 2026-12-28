"use client";

import { useEffect, useState } from "react";

export function UpdateBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;

    const onControllerChange = () => {
      // A new service worker took over an already-controlled page:
      // offer a reload so the user sees the new version.
      if (hadController) setShow(true);
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const check = () => {
      navigator.serviceWorker.getRegistration().then((reg) => reg?.update()).catch(() => {});
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    check();
    const interval = setInterval(check, 30 * 60 * 1000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
    };
  }, []);

  if (!show) return null;
  return (
    <div className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-md rounded-2xl bg-deep text-white shadow-xl px-4 py-3 flex items-center justify-between gap-3 animate-slide-up">
      <span className="text-sm font-bold">في تحديث جديد لزاجل ✨</span>
      <button
        onClick={() => window.location.reload()}
        className="shrink-0 rounded-xl bg-white text-deep text-sm font-extrabold px-4 py-2"
      >
        تحديث الآن
      </button>
    </div>
  );
}
