"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveLinkLogin } from "@/lib/auth";

const CLAIM_KEY = "aep_link_claim";
const CANT_CONNECT = "Can't connect. Check your internet, then try again.";

type Step =
  | { name: "loading" }
  | { name: "in-app-browser" }
  | { name: "ask-name" }
  | { name: "confirm"; teacher: string }
  | { name: "wrong-person" }
  | { name: "dead-link" }
  | { name: "offline" };

/** Lets this browser, and no other, retry the link if the server's reply is lost. */
function getClaim(): string {
  let claim = sessionStorage.getItem(CLAIM_KEY);
  if (!claim) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    claim = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    sessionStorage.setItem(CLAIM_KEY, claim);
  }
  return claim;
}

/** Browsers inside other apps keep their own logins, so signing in there won't last. */
const isInAppBrowser = () =>
  /FBAN|FBAV|Instagram|Line\/|MicroMessenger|; wv\)/.test(navigator.userAgent);

const post = (path: string, body: object) =>
  fetch(`/api/v1/auth/link/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export default function JoinPage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [step, setStep] = useState<Step>({ name: "loading" });
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const openLink = async (linkToken: string) => {
    setStep({ name: "loading" });
    try {
      const res = await post("preview", { token: linkToken, claim: getClaim() });
      if (res.ok) {
        const link: { name: string | null } = await res.json();
        setStep(link.name ? { name: "confirm", teacher: link.name } : { name: "ask-name" });
      } else {
        setStep(res.status < 500 ? { name: "dead-link" } : { name: "offline" });
      }
    } catch {
      setStep({ name: "offline" });
    }
  };

  useEffect(() => {
    const start = () => {
      const linkToken = window.location.hash.slice(1);
      setToken(linkToken);
      setError("");
      if (!linkToken) setStep({ name: "dead-link" });
      else if (isInAppBrowser()) setStep({ name: "in-app-browser" });
      else openLink(linkToken);
    };
    start();
    window.addEventListener("hashchange", start);
    return () => window.removeEventListener("hashchange", start);
  }, []);

  // People will tap the same old message every day, so let it open the app.
  const alreadyIn = step.name === "dead-link" && Boolean(user);
  useEffect(() => {
    if (alreadyIn) router.replace("/attendance");
  }, [alreadyIn, router]);

  const join = async (event?: FormEvent) => {
    event?.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const res = await post("redeem", { token, claim: getClaim(), name: name.trim() || null });
      if (res.status === 410) {
        setStep({ name: "dead-link" });
        return;
      }
      if (!res.ok) {
        setError(CANT_CONNECT);
        return;
      }
      const data: { access_token: string } = await res.json();
      saveLinkLogin(data.access_token);
      sessionStorage.removeItem(CLAIM_KEY);
      await refreshUser();
      router.replace("/attendance");
    } catch {
      setError(CANT_CONNECT);
    } finally {
      setPending(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const waiting = step.name === "loading" || (step.name === "dead-link" && (loading || user));
  const bigButton = "h-14 w-full text-lg";

  return (
    <main className="flex min-h-[100dvh] flex-col justify-center px-5 py-8">
      <div className="mx-auto w-full max-w-sm space-y-6 text-center">
        <Logo size="lg" className="mx-auto" />

        {waiting ? (
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-dark-red border-t-transparent" />
        ) : null}

        {step.name === "ask-name" ? (
          <form className="space-y-5" onSubmit={join}>
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold text-maroon">Welcome</h1>
              <label htmlFor="join-name" className="block text-lg">
                What is your name?
              </label>
            </div>
            <Input
              id="join-name"
              autoComplete="name"
              autoCapitalize="words"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-14 text-center text-xl"
            />
            <Button type="submit" className={bigButton} disabled={pending || !name.trim()}>
              {pending ? "Please wait…" : "Continue"}
            </Button>
          </form>
        ) : null}

        {step.name === "confirm" ? (
          <div className="space-y-5">
            <h1 className="text-3xl font-semibold text-maroon">Hello, {step.teacher}</h1>
            <Button
              className="h-auto min-h-14 w-full whitespace-normal py-3 text-lg"
              disabled={pending}
              onClick={() => join()}
            >
              {pending ? "Please wait…" : `Yes, I am ${step.teacher}`}
            </Button>
            <Button
              variant="ghost"
              className="h-12 w-full text-base"
              disabled={pending}
              onClick={() => setStep({ name: "wrong-person" })}
            >
              That is not me
            </Button>
          </div>
        ) : null}

        {step.name === "wrong-person" ? (
          <Message title="This link is for someone else">
            Ask the admin to send you your own link.
          </Message>
        ) : null}

        {step.name === "dead-link" && !waiting ? (
          <Message title="This link no longer works">
            It has been used already or is too old. Ask the admin to send you a new one.
          </Message>
        ) : null}

        {step.name === "offline" ? (
          <div className="space-y-5">
            <Message title="Can't connect">Check your internet, then try again.</Message>
            <Button className={bigButton} onClick={() => openLink(token)}>
              Try again
            </Button>
          </div>
        ) : null}

        {step.name === "in-app-browser" ? (
          <div className="space-y-5">
            <Message title="Open this in your browser">
              Copy the link, open Safari or Chrome, and paste it at the top. That way you stay
              signed in.
            </Message>
            <Button className={bigButton} onClick={copyLink}>
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button variant="ghost" className="h-12 w-full text-base" onClick={() => openLink(token)}>
              Continue here anyway
            </Button>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="text-base text-dark-red">
            {error}
          </p>
        ) : null}
      </div>
    </main>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold text-maroon">{title}</h1>
      <p className="text-lg leading-relaxed">{children}</p>
    </div>
  );
}
