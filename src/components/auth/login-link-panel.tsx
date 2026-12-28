"use client";

import { useState } from "react";
import { Copy, MessageCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import type { LoginLink } from "@/lib/types";

function describeExpiry(expiresAt: string): string {
  const minutes = Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)} minutes`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} hours`;
  return `${Math.round(minutes / (24 * 60))} days`;
}

/** Ways to hand a new sign-in link to the person it is for. */
export function LoginLinkPanel({ link, name }: { link: LoginLink; name?: string }) {
  const [copied, setCopied] = useState(false);
  // After the # so that link previews never send the token anywhere.
  const url = `${window.location.origin}/join#${link.token}`;
  const greeting = name ? `Hi ${name}` : "Hi";
  const message = `${greeting}, tap this link to open Aunty Eve's Place attendance. It is only for you, so please don't share it.\n\n${url}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="mx-auto w-fit rounded-xl border border-border bg-white p-4">
        <QRCodeSVG value={url} size={184} title="Sign-in QR code" />
      </div>
      <p className="text-center text-sm">Point the phone&apos;s camera at this code, or send the link.</p>
      <div className="grid grid-cols-2 gap-2">
        <Button asChild className="h-11">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        </Button>
        <Button type="button" variant="secondary" className="h-11" onClick={copy}>
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
      <p className="text-center text-xs text-muted">
        Works once, for one person. Expires in {describeExpiry(link.expires_at)}.
      </p>
    </div>
  );
}
