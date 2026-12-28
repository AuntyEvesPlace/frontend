"use client";

import { useEffect, useState } from "react";
import { LoginLinkPanel } from "@/components/auth/login-link-panel";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import type { LoginLink } from "@/lib/types";

/** Creates a link when it mounts, so mount it only when a link is wanted. */
export function LoginLinkDialog({
  path,
  title,
  description,
  name,
  onClose,
}: {
  path: string;
  title: string;
  description: string;
  name?: string;
  onClose: () => void;
}) {
  const [link, setLink] = useState<LoginLink | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    // Deferred, so that React's development double-mount creates only one link.
    const timer = window.setTimeout(() => {
      api<LoginLink>(path, { method: "POST" })
        .then((created) => current && setLink(created))
        .catch((e) => current && setError(e instanceof Error ? e.message : "Something went wrong"));
    }, 0);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [path]);

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {link ? <LoginLinkPanel link={link} name={name} /> : null}
        {error ? <p className="text-sm text-dark-red">{error}</p> : null}
        {!link && !error ? <p className="text-sm text-muted">Creating link…</p> : null}
      </DialogContent>
    </Dialog>
  );
}
