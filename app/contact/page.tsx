import { PaperShell } from "../components/paper-shell";

export default function ContactPage() {
  return (
    <PaperShell>
      <section className="mt-10">
        <h1 className="font-serif text-3xl">Contact</h1>
        <p className="mt-5 leading-7 text-muted">
          For account help, privacy requests or delivery concerns, write to{" "}
          <a className="underline underline-offset-4" href="mailto:hello@letters.example">
            hello@letters.example
          </a>.
        </p>
      </section>
    </PaperShell>
  );
}
