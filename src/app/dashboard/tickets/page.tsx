"use client";
import { useWorkspace } from "@/components/dashboard/workspace";
import RecoveryForm from "@/components/event/recovery-form";
import Link from "next/link";
import { TicketIcon } from "@phosphor-icons/react";

export default function Tickets() {
  const { identity, preview } = useWorkspace();
  return (
    <>
      <div className="workspace-heading">
        <h1>My tickets</h1>
      </div>
      <section className="workspace-tickets">
        <TicketIcon size={42} weight="duotone" className="text-primary" />
        <h2>Find your tickets</h2>
        {preview ? (
          <>
            <p>Sample events don’t issue tickets.</p>
            <Link href="/tickets" className="workspace-create">
              Find a real booking
            </Link>
          </>
        ) : (
          <>
            <p>
              Enter the email you registered with to get a private link. It
              works once and expires in 24 hours.
            </p>
            <RecoveryForm email={identity.email} />
          </>
        )}
      </section>
    </>
  );
}
