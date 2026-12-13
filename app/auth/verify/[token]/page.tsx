"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "../../../components/page-header";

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
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <section className="mx-auto mt-20 max-w-[640px] text-center">
        <h1 className="font-serif text-3xl">{error ? "This link cannot be used" : "Signing you in..."}</h1>
        {error && <p className="mt-5 text-muted">{error}</p>}
      </section>
    </main>
  );
}

export default function AuthVerifyPage() {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 pt-8"><PageHeader /></main>}>
      <AuthVerifyContent />
    </Suspense>
  );
}
