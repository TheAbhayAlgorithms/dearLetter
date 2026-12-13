import Link from "next/link";

export function PageHeader() {
  return (
    <header className="mx-auto flex max-w-[640px] items-center justify-between border-b border-hairline pb-5">
      <Link href="/" className="font-serif text-[21px] font-semibold tracking-[-0.02em]">
        Dear Later
      </Link>
      <nav aria-label="Main navigation" className="flex items-center gap-5 text-sm">
        <a className="text-muted hover:text-ink" href="/my-letters">My letters</a>
        <a className="text-muted hover:text-ink" href="/about">About</a>
      </nav>
    </header>
  );
}
