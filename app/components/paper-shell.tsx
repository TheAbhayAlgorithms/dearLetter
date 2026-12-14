import { ReactNode } from "react";
import { PageHeader } from "./page-header";
import { WaxSeal } from "./wax-seal";

export function PaperShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col justify-center px-4 py-6 sm:px-8 sm:py-10">
      <div className="paper-card relative mx-auto flex min-h-[calc(100vh-4.5rem)] w-full max-w-[720px] flex-col rounded-2xl px-7 pb-24 pt-7 sm:min-h-[calc(100vh-5.5rem)] sm:px-14 sm:pb-28 sm:pt-10">
        <PageHeader />
        <div className="flex-1">{children}</div>
        <WaxSeal className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8" />
      </div>
    </main>
  );
}
