"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { GoogleIcon, MicrosoftIcon, YahooIcon } from "@/components/auth/oauth-icons";
import { useAuth } from "@/components/providers/auth-provider";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { getLoginUrl, type LoginProvider } from "@/lib/auth";

const oauthButtonClass =
  "h-12 w-full justify-center gap-3 border border-border bg-white text-[15px] font-medium text-stone-800 shadow-sm hover:bg-stone-50";

export default function LoginPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [redirecting, setRedirecting] = useState<LoginProvider | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/attendance");
    }
  }, [user, loading, router]);

  const startLogin = (provider: LoginProvider) => {
    setRedirecting(provider);
    window.location.href = getLoginUrl(provider);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col px-4">
      <div className="flex flex-1 flex-col justify-center py-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto w-full max-w-sm"
        >
          <Logo size="lg" className="mx-auto mb-6" />
          <h1 className="text-center text-2xl font-semibold tracking-tight text-maroon">
            Aunty Eve&apos;s Place
          </h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-muted">
            Sign in to mark daily attendance
          </p>

          <div className="mt-8 rounded-xl border border-red-100 bg-white p-6 text-center shadow-sm">
            <p className="text-lg font-semibold text-maroon">Signed out or new here?</p>
            <p className="mt-2 text-base leading-relaxed">
              Ask the admin to send you a sign-in link, then tap it on this phone.
            </p>
          </div>

          <div className="mt-4 space-y-5 rounded-xl border border-red-100 bg-white p-6 shadow-sm">
            <div className="space-y-3">
              <Button
                type="button"
                variant="secondary"
                className={oauthButtonClass}
                disabled={Boolean(redirecting)}
                onClick={() => startLogin("google")}
              >
                <GoogleIcon className="h-5 w-5 shrink-0" />
                {redirecting === "google" ? "Redirecting…" : "Continue with Google"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className={oauthButtonClass}
                disabled={Boolean(redirecting)}
                onClick={() => startLogin("microsoft")}
              >
                <MicrosoftIcon className="h-5 w-5 shrink-0" />
                {redirecting === "microsoft"
                  ? "Redirecting…"
                  : "Continue with Microsoft"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className={oauthButtonClass}
                disabled={Boolean(redirecting)}
                onClick={() => startLogin("yahoo")}
              >
                <YahooIcon className="h-5 w-5 shrink-0" />
                {redirecting === "yahoo" ? "Redirecting…" : "Continue with Yahoo"}
              </Button>
            </div>

            <p className="pt-1 text-center text-xs leading-relaxed text-muted">
              For staff who already have an email account.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
