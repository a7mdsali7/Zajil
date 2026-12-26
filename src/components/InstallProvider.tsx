"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallCtx = {
  canPrompt: boolean;
  isStandalone: boolean;
  isIos: boolean;
  showIosSheet: boolean;
  install: () => Promise<"accepted" | "dismissed" | "ios" | "unavailable">;
  dismissIosSheet: () => void;
};

const Ctx = createContext<InstallCtx | null>(null);

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(display-mode: standalone)").matches) return true;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return iosStandalone === true;
}

function detectIos(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function InstallProvider({ children }: { children: React.ReactNode }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosSheet, setShowIosSheet] = useState(false);

  useEffect(() => {
    setIsStandalone(detectStandalone());
    setIsIos(detectIos());

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setIsStandalone(true);
    };
    const mq = window.matchMedia("(display-mode: standalone)");
    const onMode = () => setIsStandalone(detectStandalone());

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    mq.addEventListener?.("change", onMode);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      mq.removeEventListener?.("change", onMode);
    };
  }, []);

  const install = useCallback(async (): Promise<"accepted" | "dismissed" | "ios" | "unavailable"> => {
    if (isStandalone) return "unavailable";
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      setDeferred(null);
      return outcome;
    }
    if (isIos) {
      setShowIosSheet(true);
      return "ios";
    }
    return "unavailable";
  }, [deferred, isIos, isStandalone]);

  const dismissIosSheet = useCallback(() => setShowIosSheet(false), []);

  const value: InstallCtx = {
    canPrompt: !isStandalone && (deferred !== null || isIos),
    isStandalone,
    isIos,
    showIosSheet,
    install,
    dismissIosSheet,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInstall(): InstallCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useInstall must be used inside InstallProvider");
  return ctx;
}
