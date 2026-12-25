"use client";

import React from "react";
import { AuthProvider } from "@/lib/store/authStore";
import { ServiceWorkerRegistrar } from "@/components/layout/ServiceWorkerRegistrar";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ServiceWorkerRegistrar />
      {children}
    </AuthProvider>
  );
}
