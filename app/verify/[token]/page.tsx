"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { PageHeader } from "../../components/page-header";

function VerifyContent() {
  const params = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const letterId = searchParams.get("letter");
  const [status, setStatus] = useState<"waiting" | "sealed" | "error">(
    letterId ? "waiting" : "error",
  );

  useEffect(() => {
    if (!letterId) return;
    fetch(`/api/verify/${params.token}?letter=${encodeURIComponent(letterId)}`, {
      method: "POST",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setStatus("sealed");
      })
      .catch(() => setStatus("error"));
  }, [letterId, params.token]);

  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <section className="mx-auto mt-20 max-w-[640px] text-center">
        <h1 className="font-serif text-3xl">
          {status === "waiting" ? "Opening the seal..." : status === "sealed" ? "Your letter is sealed" : "This link cannot be used"}
        </h1>
        {status === "sealed" && (
          <p className="mt-5 leading-7 text-muted">
            It is tucked away and cannot be read or edited from this page.
          </p>
        )}
        {status === "error" && (
          <p className="mt-5 leading-7 text-muted">
            The link may be expired or used already.
          </p>
        )}
        <a href="/my-letters" className="mt-8 inline-block text-sm underline underline-offset-4">
          Go to My letters
        </a>
      </section>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 pt-8"><PageHeader /></main>}>
      <VerifyContent />
    </Suspense>
  );
}
