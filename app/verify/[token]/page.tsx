"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { PaperShell } from "../../components/paper-shell";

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
    <PaperShell>
      <section className="mt-14 text-center">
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
    </PaperShell>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<PaperShell><div className="mt-14 h-40" /></PaperShell>}>
      <VerifyContent />
    </Suspense>
  );
}
