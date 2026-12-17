"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg space-y-6 px-6 py-24">
      <h1 className="text-page">This page couldn’t load</h1>
      <p>
        Check your connection and try again. Your saved information is still
        available.
      </p>
      <Button onClick={reset}>Try again</Button>
      <Link className="block text-primary underline" href="/">
        Back to Gadar
      </Link>
    </main>
  );
}
