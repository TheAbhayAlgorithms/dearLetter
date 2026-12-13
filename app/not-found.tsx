import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 text-center">
      <div>
        <h1 className="font-serif text-3xl">This note is missing.</h1>
        <p className="mt-4 text-muted">The page may have moved or never existed.</p>
        <Link href="/" className="mt-7 inline-block text-sm underline underline-offset-4">
          Return to Dear Later
        </Link>
      </div>
    </main>
  );
}
