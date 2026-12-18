"use client";
import { useActionState } from "react";
import { recoverTickets } from "@/app/tickets/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export default function RecoveryForm({ email }: { email?: string } = {}) {
  const [state, action, pending] = useActionState(recoverTickets, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-2">
        <span>Email address</span>
        <Input
          name="email"
          defaultValue={email}
          type="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      {state.error && <p role="alert">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Requesting link…" : "Email my tickets"}
      </Button>
    </form>
  );
}
