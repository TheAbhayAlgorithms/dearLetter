"use client";

import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const prompts = [
  "Where are you right now?",
  "What is worrying you?",
  "Who matters most today?",
  "What do you hope has changed?",
];

function addYears(date: Date, years: number) {
  const copy = new Date(date);
  copy.setFullYear(copy.getFullYear() + years);
  return copy;
}

function dateInputValue(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

type Draft = {
  title?: string;
  body?: string;
  email?: string;
  deliveryDate?: string;
};

function readDraft(): Draft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("dear-later-draft");
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

const emptySubscribe = () => () => {};

export default function WritePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  if (!isClient) {
    return <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12" />;
  }
  return <WriteForm />;
}

function WriteForm() {
  const router = useRouter();
  const [draft] = useState<Draft | null>(() => readDraft());
  const [title, setTitle] = useState(draft?.title ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [email, setEmail] = useState(draft?.email ?? "");
  const [deliveryDate, setDeliveryDate] = useState(draft?.deliveryDate ?? "");
  const [showPrompts, setShowPrompts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const saved = Boolean(title || body || email || deliveryDate);

  useEffect(() => {
    window.localStorage.setItem(
      "dear-later-draft",
      JSON.stringify({ title, body, email, deliveryDate }),
    );
  }, [title, body, email, deliveryDate]);

  function chooseMonths(months: number) {
    const date = new Date();
    date.setMonth(date.getMonth() + months);
    setDeliveryDate(dateInputValue(date));
  }

  function chooseYears(years: number) {
    setDeliveryDate(dateInputValue(addYears(new Date(), years)));
  }

  async function sealLetter(event: FormEvent) {
    event.preventDefault();
    if (!body.trim() || !email.trim() || !deliveryDate) return;
    setSubmitting(true);
    setError("");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      const response = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, email, deliveryDate, timezone }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "We could not prepare the letter. Please try again.");
        return;
      }
      window.localStorage.removeItem("dear-later-draft");
      router.push(
        `/check-inbox?date=${encodeURIComponent(deliveryDate)}&email=${encodeURIComponent(email)}`,
      );
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const maxDate = addYears(new Date(), 50);

  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <header className="mx-auto flex max-w-[640px] items-center justify-between border-b border-hairline pb-5">
        <Link href="/" className="font-serif text-[21px] font-semibold tracking-[-0.02em]">
          Dear Later
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-5 text-sm">
          <a className="text-muted hover:text-ink" href="/my-letters">My letters</a>
          <a className="text-muted hover:text-ink" href="/about">About</a>
        </nav>
      </header>

      <form onSubmit={sealLetter} className="mx-auto mt-12 max-w-[640px] sm:mt-16">
        <label className="sr-only" htmlFor="title">Letter title</label>
        <input
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="A title, if you'd like"
          className="mb-6 w-full border-0 bg-transparent p-0 text-sm text-muted outline-none placeholder:text-muted/70"
        />

        <label className="sr-only" htmlFor="letter">Your letter</label>
        <textarea
          id="letter"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Dear future me,"
          required
          className="min-h-[330px] w-full resize-none border-0 bg-transparent p-0 font-serif text-[19px] leading-[1.7] outline-none placeholder:text-ink sm:min-h-[390px] sm:text-[20px]"
        />

        <div className="mt-3 min-h-5 text-right text-xs text-muted" aria-live="polite">
          {saved ? "Draft saved on this device" : ""}
        </div>

        <button
          type="button"
          onClick={() => setShowPrompts((value) => !value)}
          className="mt-7 text-sm text-muted underline decoration-hairline underline-offset-4 hover:text-ink"
          aria-expanded={showPrompts}
        >
          Writing prompts
        </button>
        {showPrompts && (
          <div className="mt-4 grid gap-2 border-l border-hairline pl-5 text-sm text-muted">
            {prompts.map((prompt) => (
              <button
                type="button"
                key={prompt}
                onClick={() =>
                  setBody((value: string) => value ? `${value}\n\n${prompt}\n` : `${prompt}\n`)
                }
                className="text-left hover:text-ink"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <section className="mt-14 border-t border-hairline pt-8" aria-labelledby="delivery-heading">
          <h2 id="delivery-heading" className="font-serif text-xl">When should it arrive?</h2>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["6 months", () => chooseMonths(6)],
              ["1 year", () => chooseYears(1)],
              ["5 years", () => chooseYears(5)],
              ["10 years", () => chooseYears(10)],
            ].map(([label, choose]) => (
              <button
                type="button"
                key={String(label)}
                onClick={choose as () => void}
                className="min-h-11 rounded-sm border border-hairline px-3 text-sm hover:border-muted"
              >
                {String(label)}
              </button>
            ))}
          </div>

          <label className="mt-5 block text-sm text-muted" htmlFor="delivery-date">
            Or choose any date
          </label>
          <input
            id="delivery-date"
            type="date"
            value={deliveryDate}
            min={dateInputValue(tomorrow)}
            max={dateInputValue(maxDate)}
            onChange={(event) => setDeliveryDate(event.target.value)}
            required
            className="mt-2 h-11 w-full rounded-sm border border-hairline bg-transparent px-3 outline-none focus:border-wax"
          />

          <label className="mt-7 block text-sm text-muted" htmlFor="email">Your email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="mt-2 h-12 w-full rounded-sm border border-hairline bg-transparent px-3 outline-none placeholder:text-muted/60 focus:border-wax"
          />

          <button
            type="submit"
            disabled={submitting || !body.trim() || !email || !deliveryDate}
            className="mt-7 h-12 w-full rounded-sm bg-wax px-5 text-sm font-medium text-[#fffaf2] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
          >
            {submitting ? "Sealing..." : "Seal letter"}
          </button>
          {error && (
            <p role="alert" className="mt-3 text-sm text-wax">
              {error}
            </p>
          )}
          <p className="mt-4 text-xs leading-5 text-muted">
            We&apos;ll send a confirmation link first. Nothing is sealed until you open it.
          </p>
        </section>
      </form>
    </main>
  );
}
