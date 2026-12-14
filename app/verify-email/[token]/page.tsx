"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PaperShell } from "../../components/paper-shell";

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
    <PaperShell>
      <section className="mt-14 text-center">
        <h1 className="font-serif text-3xl">
          {status === "waiting" ? "Confirming your email..." : status === "done" ? "Email confirmed" : "This link cannot be used"}
        </h1>
        {status === "done" && <p className="mt-5 text-muted">Your sealed letter has been updated.</p>}
      </section>
    </PaperShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<PaperShell><div className="mt-14 h-40" /></PaperShell>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
