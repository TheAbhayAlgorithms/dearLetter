import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function PageHeader() {
  return (
    <header className="flex items-center justify-between border-b border-hairline pb-4">
      <Link href="/" className="font-serif text-[36px] font-normal leading-none tracking-[-0.02em] sm:text-[42px]">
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
