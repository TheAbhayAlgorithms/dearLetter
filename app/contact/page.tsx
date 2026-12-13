import { PageHeader } from "../components/page-header";

export default function ContactPage() {
  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <section className="mx-auto mt-16 max-w-[640px]">
        <h1 className="font-serif text-3xl">Contact</h1>
        <p className="mt-5 leading-7 text-muted">
          For account help, privacy requests or delivery concerns, write to{" "}
          <a className="underline underline-offset-4" href="mailto:hello@letters.example">
            hello@letters.example
          </a>.
        </p>
      </section>
    </main>
  );
}
