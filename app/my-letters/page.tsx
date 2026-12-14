"use client";

import { useEffect, useState } from "react";
import { PaperShell } from "../components/paper-shell";
import { HighlightedText } from "../components/highlighted-text";
import { SlotsCard } from "../components/slots-card";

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
    fetch("/api/account")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        setBackupEmail(data.backupEmail ?? "");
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

  return (
    <PaperShell>
      <section className="mt-10">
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
          <div className="mt-6">
            <SlotsCard
              inTransit={
                letters.filter(
                  (l) => l.status === "sealed" || l.status === "retrying" || l.status === "sending",
                ).length
              }
              maxSlots={5}
            />
          </div>
          <div className="mt-8 border-b border-hairline pb-6">
            <label htmlFor="backup-email" className="block text-sm text-muted">
              Backup email
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="backup-email"
                type="email"
                value={backupEmail}
                onChange={(event) => setBackupEmail(event.target.value)}
                placeholder="backup@example.com"
                className="h-11 min-w-0 flex-1 rounded-sm border border-hairline bg-transparent px-3 outline-none focus:border-wax"
              />
              <button type="button" onClick={saveBackupEmail} className="h-11 rounded-sm border border-hairline px-4 text-sm">
                Save
              </button>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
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
                    <p className="mt-6 whitespace-pre-wrap font-serif text-[19px] leading-[1.7] tracking-[-0.01em]">
                      <HighlightedText text={letter.body} />
                    </p>
                  )}
                  {letter.status === "sealed" && (
                    <div className="mt-5">
                      {editingLetterId !== letter.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLetterId(letter.id);
                            setNewDeliveryDate(letter.deliveryDate);
                            setNewEmail("");
                          }}
                          className="text-sm text-muted underline underline-offset-4"
                        >
                          Change date or email
                        </button>
                      ) : (
                        <div className="mt-3 grid gap-3 rounded-sm border border-hairline p-4">
                          <label className="text-sm text-muted" htmlFor={`date-${letter.id}`}>
                            New delivery date
                          </label>
                          <input
                            id={`date-${letter.id}`}
                            type="date"
                            value={newDeliveryDate}
                            onChange={(event) => setNewDeliveryDate(event.target.value)}
                            className="h-11 rounded-sm border border-hairline bg-transparent px-3"
                          />
                          <label className="text-sm text-muted" htmlFor={`email-${letter.id}`}>
                            New email
                          </label>
                          <input
                            id={`email-${letter.id}`}
                            type="email"
                            value={newEmail}
                            onChange={(event) => setNewEmail(event.target.value)}
                            placeholder="owner@example.com"
                            className="h-11 rounded-sm border border-hairline bg-transparent px-3"
                          />
                          <button type="button" onClick={() => updateSealedLetter(letter.id)} className="h-11 rounded-sm bg-wax text-sm text-[#fffaf2]">
                            Save changes
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteLetter(letter.id)}
                        className="mt-5 block text-sm text-muted underline underline-offset-4"
                      >
                        Delete letter
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
          </div>
        )}
      </section>
    </PaperShell>
  );
}
