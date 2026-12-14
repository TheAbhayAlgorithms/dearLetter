import { PaperShell } from "../components/paper-shell";
import Link from "next/link";
import { Suspense } from "react";

async function CheckInboxContent({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; email?: string }>;
}) {
  const params = await searchParams;
  const date = params.date
    ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
        new Date(`${params.date}T12:00:00`),
      )
    : "your chosen date";

  return (
    <PaperShell>
      <section className="mt-14 text-center">
        <div className="mx-auto h-10 w-10 rounded-full border border-wax" aria-hidden="true" />
        <h1 className="mt-7 font-serif text-3xl">Check your inbox</h1>
        <p className="mx-auto mt-5 max-w-md leading-7 text-muted">
          We sent a confirmation link to <strong className="font-medium text-ink">{params.email ?? "your email"}</strong>.
          Open it to seal the letter for {date}.
        </p>
        <Link href="/" className="mt-8 inline-block text-sm underline underline-offset-4">
          Write another letter
        </Link>
      </section>
    </PaperShell>
  );
}

export default function CheckInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; email?: string }>;
}) {
  return (
    <Suspense fallback={<PaperShell><div className="mt-14 h-40" /></PaperShell>}>
      <CheckInboxContent searchParams={searchParams} />
    </Suspense>
  );
}
