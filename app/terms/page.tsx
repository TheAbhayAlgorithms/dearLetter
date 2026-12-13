import { PageHeader } from "../components/page-header";

export default function TermsPage() {
  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <article className="mx-auto mt-16 max-w-[640px] font-serif leading-[1.75]">
        <h1 className="text-3xl">Terms</h1>
        <p className="mt-6 text-lg">
          Dear Later is for people aged 16 or older. You agree to send letters only to an email
          address you own and to use the service lawfully.
        </p>
        <h2 className="mt-10 text-xl">Service care</h2>
        <p className="mt-3 text-lg">
          We work to deliver each sealed letter once and never early. Email and infrastructure
          outages can occur, and we promise to retry, recover and never quietly discard a letter.
        </p>
        <h2 className="mt-10 text-xl">Letters and risk</h2>
        <p className="mt-3 text-lg">
          Letters are personal correspondence, not legal, medical or financial advice.
        </p>
      </article>
    </main>
  );
}
