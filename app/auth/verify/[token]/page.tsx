"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PaperShell } from "../../../components/paper-shell";

function AuthVerifyContent() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/auth/verify/${params.token}`, { method: "POST" })
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error);
        router.replace("/my-letters");
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not sign in."));
  }, [params.token, router]);

  return (
    <PaperShell>
      <section className="mt-14 text-center">
        <h1 className="font-serif text-3xl">{error ? "This link cannot be used" : "Signing you in..."}</h1>
        {error && <p className="mt-5 text-muted">{error}</p>}
      </section>
    </PaperShell>
  );
}

export default function AuthVerifyPage() {
  return (
    <Suspense fallback={<PaperShell><div className="mt-14 h-40" /></PaperShell>}>
      <AuthVerifyContent />
    </Suspense>
  );
}
