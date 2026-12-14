import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function PageHeader() {
  return (
    <header className="flex items-center justify-between border-b border-hairline pb-4">
      <Link href="/" className="font-serif text-[28px] font-normal tracking-[-0.02em] sm:text-[32px]">
        Dear Later
      </Link>
      <nav aria-label="Main navigation" className="flex items-center gap-4 text-sm sm:gap-5">
        <Link className="text-muted transition-colors hover:text-ink" href="/my-letters">
          My letters
        </Link>
        <Link className="text-muted transition-colors hover:text-ink" href="/about">
          About
        </Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}
