import { ReactNode } from "react";
import { PageHeader } from "./page-header";
import { WaxSeal } from "./wax-seal";

export function PaperShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 sm:py-12">
      <div className="paper-card relative mx-auto max-w-[660px] rounded-xl px-6 pb-20 pt-7 sm:px-11 sm:pb-24 sm:pt-9">
        <PageHeader />
        {children}
        <WaxSeal className="absolute bottom-5 right-5 sm:bottom-7 sm:right-7" />
      </div>
    </main>
  );
}
