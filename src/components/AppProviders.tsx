"use client";

import { LocaleProvider } from "@/lib/i18n/context";
import { ToastProvider } from "./Toast";
import { SnapshotProvider } from "./SnapshotProvider";
import { InstallProvider } from "./InstallProvider";
import { IosInstallSheet } from "./InstallAppButton";
import { VisitBeacon } from "./VisitBeacon";
import { UpdateBanner } from "./UpdateBanner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <ToastProvider>
        <InstallProvider>
          <SnapshotProvider>
            {children}
            <IosInstallSheet />
            <VisitBeacon />
            <UpdateBanner />
          </SnapshotProvider>
        </InstallProvider>
      </ToastProvider>
    </LocaleProvider>
  );
}
