"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Link2,
  Mail,
  Plus,
  Shield,
  ShieldOff,
  Smartphone,
  User,
  UserMinus,
} from "lucide-react";
import { LoginLinkDialog } from "@/components/auth/login-link-dialog";
import { PageHeader } from "@/components/layout/page-header";
import { DevicesDialog } from "@/components/teachers/devices-dialog";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorBanner } from "@/components/ui/error-banner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { LoadError } from "@/components/ui/load-error";
import { api, errorReason } from "@/lib/api";
import type { PendingInvite, Teacher, TeacherRole } from "@/lib/types";
import { cn } from "@/lib/utils";

type RoleAction = { id: string; role: TeacherRole; name: string };
type InviteMode = "link" | "oauth";
const INVITE_MODES: { mode: InviteMode; label: string }[] = [
  { mode: "link", label: "Link" },
  { mode: "oauth", label: "Email" },
];

export function TeachersPage() {
  const { user, refreshUser } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [roleAction, setRoleAction] = useState<RoleAction | null>(null);
  const [inviteMode, setInviteMode] = useState<InviteMode>("link");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [invitingByLink, setInvitingByLink] = useState(false);
  const [linkFor, setLinkFor] = useState<Teacher | null>(null);
  const [devicesFor, setDevicesFor] = useState<Teacher | null>(null);

  const canManageRoles = user?.can_manage_roles ?? false;

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [teacherList, inviteList] = await Promise.all([
        api<Teacher[]>("/api/v1/teachers"),
        api<PendingInvite[]>("/api/v1/teachers/invites"),
      ]);
      setTeachers(teacherList);
      setInvites(inviteList);
    } catch (e) {
      setLoadError(errorReason(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetInviteForm = () => {
    setName("");
    setEmail("");
    setInviteMode("link");
    setError("");
  };

  const cancelInvite = async (id: string) => {
    setError("");
    try {
      await api(`/api/v1/teachers/invites/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to cancel invite");
    }
  };

  const invite = async () => {
    setError("");
    if (inviteMode === "link") {
      setOpen(false);
      setInvitingByLink(true);
      return;
    }
    try {
      await api<Teacher>("/api/v1/teachers", {
        method: "POST",
        body: JSON.stringify({ name, email, role: "teacher" }),
      });
      setOpen(false);
      resetInviteForm();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invite failed");
    }
  };

  const deactivate = async (id: string) => {
    setError("");
    try {
      await api(`/api/v1/teachers/${id}`, { method: "DELETE" });
      setConfirmId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to remove teacher");
    }
  };

  const changeRole = async (action: RoleAction) => {
    setError("");
    try {
      await api(`/api/v1/teachers/${action.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: action.role }),
      });
      setRoleAction(null);
      await load();
      if (user?.id === action.id) {
        await refreshUser();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update role");
    }
  };

  const inviteValid = inviteMode === "link" || Boolean(name.trim() && email.trim());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers"
        description="Send each teacher a sign-in link. They tap it and stay signed in."
        action={
          <Button
            onClick={() => {
              resetInviteForm();
              setOpen(true);
            }}
            size="sm"
          >
            <Plus className="h-4 w-4" />
            Invite
          </Button>
        }
      />

      {error && !open && !confirmId && !roleAction ? (
        <ErrorBanner message={error} />
      ) : null}

      {invites.length > 0 ? (
        <Card>
          <CardContent className="space-y-2 py-3.5">
            <p className="text-sm font-medium">Invite links not used yet</p>
            {invites.map((pending) => (
              <div key={pending.id} className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  Created{" "}
                  {new Date(pending.created_at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
                <Button size="sm" variant="ghost" onClick={() => cancelInvite(pending.id)}>
                  Cancel
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {loading ? (
        <ListSkeleton count={2} itemClassName="h-20" />
      ) : loadError ? (
        <LoadError what="teachers" reason={loadError} onRetry={load} />
      ) : teachers.length === 0 ? (
        <EmptyState
          title="No teachers invited"
          description="Add staff so they can sign in and mark attendance."
          action={
            <Button
              onClick={() => {
                resetInviteForm();
                setOpen(true);
              }}
              size="sm"
            >
              <Plus className="h-4 w-4" />
              Invite teacher
            </Button>
          }
        />
      ) : (
        <div className="space-y-2">
          {teachers.map((teacher) => {
            const isLocal = teacher.auth_mode === "local";
            const isLink = teacher.auth_mode === "link";
            const identity = isLink
              ? "Joined by link"
              : (isLocal ? teacher.username : teacher.email) ?? "—";
            // Signing in as another admin is reserved for the main admin.
            const canManageSignIn =
              teacher.role !== "admin" || canManageRoles || teacher.id === user?.id;
            return (
              <Card key={teacher.id}>
                <CardContent className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {teacher.name}
                      {teacher.role === "admin" && (
                        <span className="ml-2 text-xs font-normal text-dark-red">
                          admin
                        </span>
                      )}
                      <span className="ml-2 text-xs font-normal text-muted">
                        {isLink ? "link" : isLocal ? "username" : "email"}
                      </span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted">
                      {isLink ? (
                        <Link2 className="h-3 w-3 shrink-0" />
                      ) : isLocal ? (
                        <User className="h-3 w-3 shrink-0" />
                      ) : (
                        <Mail className="h-3 w-3 shrink-0" />
                      )}
                      {identity}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {teacher.last_login_at ? "Active" : "Pending first login"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {canManageSignIn ? (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => setLinkFor(teacher)}>
                          <Link2 className="h-4 w-4" />
                          Generate new link
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Phones signed in as ${teacher.name}`}
                          title="Signed-in phones"
                          onClick={() => setDevicesFor(teacher)}
                        >
                          <Smartphone className="h-4 w-4 text-muted" />
                        </Button>
                      </>
                    ) : null}
                    {canManageRoles && teacher.id !== user?.id ? (
                      teacher.role === "admin" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove admin from ${teacher.name}`}
                          onClick={() =>
                            setRoleAction({
                              id: teacher.id,
                              role: "teacher",
                              name: teacher.name,
                            })
                          }
                        >
                          <ShieldOff className="h-4 w-4 text-muted" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Make ${teacher.name} admin`}
                          onClick={() =>
                            setRoleAction({
                              id: teacher.id,
                              role: "admin",
                              name: teacher.name,
                            })
                          }
                        >
                          <Shield className="h-4 w-4 text-dark-red" />
                        </Button>
                      )
                    ) : null}
                    {teacher.role !== "admin" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${teacher.name}`}
                        onClick={() => setConfirmId(teacher.id)}
                      >
                        <UserMinus className="h-4 w-4 text-dark-red" />
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {invitingByLink ? (
        <LoginLinkDialog
          path="/api/v1/teachers/invites"
          title="Invite a new teacher"
          description="They open this, type their name, and they're in."
          onClose={() => {
            setInvitingByLink(false);
            load();
          }}
        />
      ) : null}
      {linkFor ? (
        <LoginLinkDialog
          path={`/api/v1/teachers/${linkFor.id}/login-link`}
          title={`New link for ${linkFor.name}`}
          description="Any earlier unused link stops working. Phones already signed in stay signed in."
          name={linkFor.name}
          onClose={() => setLinkFor(null)}
        />
      ) : null}
      {devicesFor ? (
        <DevicesDialog teacher={devicesFor} onClose={() => setDevicesFor(null)} />
      ) : null}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) resetInviteForm();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite teacher</DialogTitle>
            <DialogDescription>
              {inviteMode === "link"
                ? "Create a link for one new teacher. They tap it and type their name."
                : "They sign in with Google, Microsoft or Yahoo."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {INVITE_MODES.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setInviteMode(mode)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                    inviteMode === mode
                      ? "border-maroon bg-maroon text-white"
                      : "border-border bg-white text-stone-700 hover:bg-stone-50",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {inviteMode === "link" ? (
              <p className="text-sm text-muted">
                For a teacher already on the list, close this and use Generate new link beside
                their name instead.
              </p>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="t-name">Name</Label>
                  <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="t-email">Email</Label>
                  <Input
                    id="t-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </>
            )}
            {error && <p className="text-sm text-dark-red">{error}</p>}
            <Button className="w-full" onClick={invite} disabled={!inviteValid}>
              {inviteMode === "link" ? "Create link" : "Add teacher"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(confirmId)} onOpenChange={() => { setConfirmId(null); setError(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove teacher?</DialogTitle>
            <DialogDescription>They won&apos;t be able to sign in anymore.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {error && <p className="text-sm text-dark-red">{error}</p>}
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirmId(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => confirmId && deactivate(confirmId)}
              >
                Remove
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(roleAction)} onOpenChange={() => { setRoleAction(null); setError(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {roleAction?.role === "admin" ? "Make admin?" : "Remove admin?"}
            </DialogTitle>
            <DialogDescription>
              {roleAction?.role === "admin"
                ? `${roleAction.name} will be able to manage students, teachers, and logs.`
                : `${roleAction?.name} will lose admin access but can still mark attendance.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {error && <p className="text-sm text-dark-red">{error}</p>}
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setRoleAction(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={() => roleAction && changeRole(roleAction)}
              >
                {roleAction?.role === "admin" ? "Make admin" : "Remove admin"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
