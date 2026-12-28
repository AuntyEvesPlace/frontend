"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading, unreachable, refreshUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user && !unreachable) {
      router.replace("/login");
    }
  }, [loading, user, unreachable, router]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-pulse rounded-full border-2 border-dark-red border-t-transparent" />
      </div>
    );
  }

  if (!user && unreachable) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-lg">Can&apos;t connect. Check your internet, then try again.</p>
        <Button className="h-14 px-8 text-lg" onClick={() => refreshUser()}>
          Try again
        </Button>
      </div>
    );
  }

  if (!user) return null;
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { isAdmin, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAdmin) {
      router.replace("/attendance");
    }
  }, [isAdmin, loading, router]);

  if (loading || !isAdmin) return null;
  return <>{children}</>;
}
