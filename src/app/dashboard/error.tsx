"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-6 py-24">
      <h1 className="text-page">Your workspace couldn’t load</h1>
      <p className="my-6">Check your connection and try again.</p>
      <Button onClick={reset}>Try again</Button>
      <Link href="/" className="ml-5 text-primary underline">
        View site
      </Link>
    </main>
  );
}
