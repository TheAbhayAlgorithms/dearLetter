import { Suspense } from "react";
import WritePage from "./write-page";

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <WritePage />
    </Suspense>
  );
}
