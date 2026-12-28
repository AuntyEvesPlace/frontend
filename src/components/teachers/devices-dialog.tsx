"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import type { DeviceSession, Teacher } from "@/lib/types";

const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function DevicesDialog({ teacher, onClose }: { teacher: Teacher; onClose: () => void }) {
  const [sessions, setSessions] = useState<DeviceSession[] | null>(null);
  const [error, setError] = useState("");
  const path = `/api/v1/teachers/${teacher.id}/sessions`;

  const load = useCallback(async () => {
    try {
      setSessions(await api<DeviceSession[]>(path));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load phones");
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  const signOutDevice = async (id: string) => {
    setError("");
    try {
      await api(`${path}/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to sign out");
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{teacher.name}&apos;s phones</DialogTitle>
          <DialogDescription>
            Sign out a phone that is lost or no longer used. It stops working right away.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {sessions?.map((session) => (
            <div
              key={session.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{session.device}</p>
                <p className="text-xs text-muted">Last used {formatDate(session.last_used_at)}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => signOutDevice(session.id)}>
                Sign out
              </Button>
            </div>
          ))}
          {sessions?.length === 0 ? (
            <p className="text-sm text-muted">No phones are signed in by link.</p>
          ) : null}
          {error ? <p className="text-sm text-dark-red">{error}</p> : null}
          {teacher.auth_mode !== "link" ? (
            <p className="text-xs text-muted">
              Google, Microsoft and Yahoo sign-ins are not listed here.
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
