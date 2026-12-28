"use client";

import { BottomNav } from "@/components/layout/bottom-nav";
import { Navbar } from "@/components/layout/navbar";
import { RequireAuth } from "@/components/layout/require-auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <div className="min-h-[100dvh] bg-surface">
        <Navbar />
        <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-8">
          {children}
        </main>
        <BottomNav />
      </div>
    </RequireAuth>
  );
}
