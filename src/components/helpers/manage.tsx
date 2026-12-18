"use client";
import { useEffect, useState, useTransition } from "react";
import { helpers, type Helper } from "@/app/check-in/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { UserPlusIcon } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
export default function ManageHelpers({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const [rows, setRows] = useState<Helper[]>([]),
    [email, setEmail] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [revoke, setRevoke] = useState<Helper | null>(null),
    [pending, start] = useTransition();
  useEffect(() => {
    let active = true;
    helpers(id)
      .then((r) => {
        if (active) {
          if ("error" in r) setError(r.error);
          else setRows(r);
        }
      })
      .catch(() => active && setError("Couldn’t load helpers."));
    return () => {
      active = false;
    };
  }, [id]);
  async function update(address: string | null, remove: string | null = null) {
    setError("");
    setMessage("");
    try {
      const r = await helpers(id, address, remove);
      if ("error" in r) setError(r.error);
      else {
        setRows(r);
        setEmail("");
        setRevoke(null);
        setMessage(
          remove
            ? "Helper access revoked."
            : "Invitation queued. The helper must accept using the invited email.",
        );
      }
    } catch {
      setError(
        "Couldn’t reach Gadar. Refresh to check the current helper status.",
      );
    }
  }
  return (
    <section className="manage-panel space-y-4">
      <h2>Check-in helpers</h2>
      <p>
        Helpers can scan and look up guests for this event only. They cannot
        export attendees, edit events, manage helpers or view finances.
      </p>
      {status === "published" && (
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(() => update(email.trim()));
          }}
        >
          <Input
            aria-label="Helper email address"
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" variant="secondary" loading={pending}>
            Invite helper
          </Button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!rows.length && (
        <EmptyState
          inset
          level={3}
          art={<UserPlusIcon size={48} weight="duotone" aria-hidden />}
          title="No helpers invited yet"
        >
          {status === "published"
            ? "Invite someone by email to help scan tickets at the door."
            : status === "draft"
              ? "You can invite helpers once the event is published."
              : "Helper invitations are closed for this event."}
        </EmptyState>
      )}
      {rows.map((h) => (
        <div
          key={h.id}
          className="flex flex-wrap items-center justify-between gap-3 border-t py-3"
        >
          <div>
            <strong>{h.email}</strong>
            <p className="text-sm">
              {h.status}{" "}
              {h.status === "pending"
                ? h.sent
                  ? "· Email accepted by provider"
                  : "· Email queued"
                : ""}
            </p>
          </div>
          {h.status !== "revoked" && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setRevoke(h)}
            >
              Revoke access
            </Button>
          )}
        </div>
      ))}
      <p className="text-sm text-muted-foreground">
        Invitations expire in seven days. Repeat an invitation after five
        minutes to resend it. Revocation stops the next lookup or admission.
      </p>
      <Dialog
        open={!!revoke}
        onOpenChange={(v) => {
          if (!pending && !v) setRevoke(null);
        }}
      >
        <DialogContent className="p-6">
          <DialogTitle>Revoke helper access?</DialogTitle>
          <DialogDescription>
            {revoke?.email} will no longer be able to look up or admit guests
            for this event.
          </DialogDescription>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setRevoke(null)}
              disabled={pending}
            >
              Keep access
            </Button>
            <Button
              loading={pending}
              onClick={() => start(() => update(null, revoke!.id))}
            >
              Revoke access
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
