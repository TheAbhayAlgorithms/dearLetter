"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "../../components/page-header";

function VerifyEmailContent() {
  const params = useParams<{ token: string }>();
  const [status, setStatus] = useState<"waiting" | "done" | "error">("waiting");

  useEffect(() => {
    fetch(`/api/verify-email/${params.token}`, { method: "POST" })
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error);
        setStatus("done");
      })
      .catch(() => setStatus("error"));
  }, [params.token]);

  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <section className="mx-auto mt-20 max-w-[640px] text-center">
        <h1 className="font-serif text-3xl">
          {status === "waiting" ? "Confirming your email..." : status === "done" ? "Email confirmed" : "This link cannot be used"}
        </h1>
        {status === "done" && <p className="mt-5 text-muted">Your sealed letter has been updated.</p>}
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 pt-8"><PageHeader /></main>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
