"use client";

import { useState } from "react";
import { PageHeader } from "../components/page-header";

export default function MyLettersPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <section className="mx-auto mt-16 max-w-[640px]">
        <h1 className="font-serif text-3xl">My letters</h1>
        {!sent ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSent(true);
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
        ) : (
          <p className="mt-8 leading-7 text-muted">
            Check <strong className="font-medium text-ink">{email}</strong>. A one-time sign-in link will be there shortly.
          </p>
        )}
      </section>
    </main>
  );
}
