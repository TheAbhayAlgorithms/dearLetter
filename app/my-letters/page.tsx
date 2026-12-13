"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "../components/page-header";

export default function MyLettersPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [backupEmail, setBackupEmail] = useState("");
  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [newDeliveryDate, setNewDeliveryDate] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [letters, setLetters] = useState<Array<{
    id: string;
    title: string | null;
    deliveryDate: string;
    writtenAt: string;
    status: string;
    body: string | null;
  }>>([]);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    fetch("/api/letters")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        setLetters(data.letters ?? []);
        setSignedIn(true);
      })
      .catch(() => undefined);
  }, []);

  async function deleteLetter(id: string) {
    const response = await fetch(`/api/letters/${id}`, { method: "DELETE" });
    if (response.ok) setLetters((current) => current.filter((letter) => letter.id !== id));
  }

  async function exportLetters() {
    const anchor = document.createElement("a");
    anchor.href = "/api/letters/export";
    anchor.download = "dear-later-export.json";
    anchor.click();
  }

  async function deleteAccount() {
    const response = await fetch("/api/account", { method: "DELETE" });
    if (response.ok) {
      setSignedIn(false);
      setLetters([]);
    }

    async function saveBackupEmail() {
      await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ backupEmail: backupEmail || null }),
      });
    }

    async function updateSealedLetter(id: string) {
      await fetch(`/api/letters/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryDate: newDeliveryDate || undefined,
          email: newEmail || undefined,
        }),
      });
      setEditingLetterId(null);
    }
  }

  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <section className="mx-auto mt-16 max-w-[640px]">
        <h1 className="font-serif text-3xl">My letters</h1>
        {!sent && !signedIn ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              fetch("/api/auth/signin", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
              }).then(() => setSent(true));
            }}
            className="mt-8 max-w-md"
          >
            <label htmlFor="sign-in-email" className="block text-sm text-muted">
              Sign in with a link sent to your email
            </label>
            <input
              id="sign-in-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              className="mt-3 h-12 w-full rounded-sm border border-hairline bg-transparent px-3 outline-none focus:border-wax"
            />
            <button className="mt-5 h-12 rounded-sm bg-wax px-5 text-sm text-[#fffaf2]">
              Send sign-in link
            </button>
          </form>
        ) : sent ? (
          <p className="mt-8 leading-7 text-muted">
            Check <strong className="font-medium text-ink">{email}</strong>. A one-time sign-in link will be there shortly.
          </p>
        ) : null}

        {signedIn && (
          <div>
          <div className="mt-8 flex justify-end">
            <button type="button" onClick={exportLetters} className="text-sm text-muted underline underline-offset-4">
              Export letters
            </button>
            <button type="button" onClick={deleteAccount} className="ml-5 text-sm text-muted underline underline-offset-4">
              Delete account
            </button>
          </div>
          <div className="mt-4 divide-y divide-hairline border-y border-hairline">
            {letters.length === 0 ? (
              <p className="py-8 text-muted">No letters yet.</p>
            ) : (
              letters.map((letter) => (
                <article key={letter.id} className="py-6">
                  <h2 className="font-serif text-xl">{letter.title || "Untitled letter"}</h2>
                  <p className="mt-2 text-sm text-muted">
                    {letter.status === "sealed" ? "Sealed" : letter.status} ·
                    {" "}Arrives {letter.deliveryDate}
                  </p>
                  {letter.body && (
                    <p className="mt-6 whitespace-pre-wrap font-serif text-[19px] leading-[1.7]">
                      {letter.body}
                    </p>
                  )}
                  {letter.status === "sealed" && (
                    <button
                      type="button"
                      onClick={() => deleteLetter(letter.id)}
                      className="mt-5 text-sm text-muted underline underline-offset-4"
                    >
                      Delete letter
                    </button>
                  )}
                </article>
              ))
            )}
          </div>
          </div>
        )}
      </section>
    </main>
  );
}
