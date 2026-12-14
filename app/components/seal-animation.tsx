"use client";

import { useEffect, useState } from "react";
import { WaxSeal } from "./wax-seal";

export function SealAnimation({
  email,
  deliveryDate,
  onReset,
}: {
  email: string;
  deliveryDate: string;
  onReset: () => void;
}) {
  const [stage, setStage] = useState<"folding" | "closing" | "sealing" | "done">("folding");

  useEffect(() => {
    const t1 = setTimeout(() => setStage("closing"), 850);
    const t2 = setTimeout(() => setStage("sealing"), 1550);
    const t3 = setTimeout(() => setStage("done"), 2300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const formattedDate = deliveryDate
    ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
        new Date(`${deliveryDate}T12:00:00`),
      )
    : "your chosen date";

  return (
    <section className="mx-auto mt-10 flex max-w-md flex-col items-center py-6 text-center sm:mt-14">
      {/* Envelope & folding letter stage */}
      <div className="relative h-56 w-72 sm:h-60 sm:w-80" aria-hidden="true">
        {/* Envelope back */}
        <div className="absolute inset-x-0 bottom-0 h-44 rounded-lg border border-hairline bg-paper shadow-md" />

        {/* Folding letter */}
        <div
          className={`absolute inset-x-5 bottom-8 h-36 origin-bottom rounded-sm border border-hairline bg-[#fffdf8] p-4 text-left shadow-sm transition-all duration-700 ease-in-out dark:bg-[#2a2520] ${
            stage === "folding"
              ? "translate-y-[-28px] scale-y-95 opacity-100"
              : "translate-y-4 scale-y-[0.38] opacity-0"
          }`}
        >
          <div className="h-1.5 w-20 rounded-full bg-muted/25" />
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-muted/20" />
          <div className="mt-2 h-1.5 w-5/6 rounded-full bg-muted/20" />
          <div className="mt-2 h-1.5 w-2/3 rounded-full bg-muted/20" />
          {/* Fold crease line */}
          <div
            className={`absolute inset-x-0 top-1/2 h-px bg-hairline transition-opacity duration-500 ${
              stage === "folding" ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>

        {/* Envelope pocket front (bottom & side triangles) */}
        <svg
          viewBox="0 0 320 176"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full"
        >
          <path
            d="M0,0 L160,104 L320,0 L320,176 L0,176 Z"
            fill="var(--paper)"
            stroke="var(--hairline)"
            strokeWidth="1.5"
          />
          <path
            d="M0,176 L122,94 M320,176 L198,94"
            stroke="var(--hairline)"
            strokeWidth="1.2"
          />
        </svg>

        {/* Envelope top flap */}
        <div
          className={`absolute inset-x-0 bottom-[176px] origin-bottom transition-transform duration-700 ease-in-out ${
            stage === "folding"
              ? "rotate-x-180 -translate-y-0.5 opacity-85"
              : "rotate-x-0 opacity-100"
          }`}
          style={{ transformStyle: "preserve-3d", perspective: "700px" }}
        >
          <svg
            viewBox="0 0 320 104"
            className={`h-[104px] w-full transition-transform duration-700 ease-in-out ${
              stage === "folding" ? "-scale-y-100" : "scale-y-100"
            }`}
            style={{ transformOrigin: "bottom center" }}
          >
            <path
              d="M0,0 L320,0 L160,104 Z"
              fill="var(--paper)"
              stroke="var(--hairline)"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Wax seal stamping onto the envelope */}
        <div
          className={`absolute bottom-[68px] right-[18px] transition-all duration-500 ease-out sm:right-[22px] ${
            stage === "folding" || stage === "closing"
              ? "pointer-events-none scale-150 opacity-0 -translate-y-6"
              : stage === "sealing"
                ? "scale-95 opacity-100 translate-y-0"
                : "scale-100 opacity-100 translate-y-0"
          }`}
        >
          <WaxSeal />
        </div>
      </div>

      {/* Status & Check your inbox message */}
      <div className="mt-8 min-h-[150px]">
        {stage !== "done" ? (
          <p className="font-serif text-xl text-muted animate-pulse">
            {stage === "folding"
              ? "Folding your letter..."
              : stage === "closing"
                ? "Tucking it into the envelope..."
                : "Pressing the wax seal..."}
          </p>
        ) : (
          <div className="animate-[fadeInUp_0.5s_ease-out_forwards]">
            <h1 className="font-serif text-3xl">Check your inbox</h1>
            <p className="mx-auto mt-4 max-w-md leading-7 text-muted">
              We sent a confirmation link to{" "}
              <strong className="font-medium text-ink">{email}</strong>. Open it to seal the letter
              for {formattedDate}.
            </p>
            <button
              type="button"
              onClick={onReset}
              className="mt-7 inline-block text-sm underline underline-offset-4 hover:text-ink"
            >
              Write another letter
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
