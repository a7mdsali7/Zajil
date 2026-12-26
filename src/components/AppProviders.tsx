"use client";

import { LocaleProvider } from "@/lib/i18n/context";
import { ToastProvider } from "./Toast";
import { SnapshotProvider } from "./SnapshotProvider";
import { InstallProvider } from "./InstallProvider";
import { IosInstallSheet } from "./InstallAppButton";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <ToastProvider>
        <InstallProvider>
          <SnapshotProvider>
            {children}
            <IosInstallSheet />
          </SnapshotProvider>
        </InstallProvider>
      </ToastProvider>
    </LocaleProvider>
  );
}
