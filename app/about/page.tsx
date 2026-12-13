import { PageHeader } from "../components/page-header";

export default function AboutPage() {
  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <article className="mx-auto mt-16 max-w-[640px] font-serif leading-[1.75]">
        <h1 className="text-3xl">A note can wait for you.</h1>
        <p className="mt-6 text-lg">
          Dear Later keeps a letter in one place until the day you choose. It feels like finding
          an old note in a drawer: your words, exactly as you left them.
        </p>
        <h2 className="mt-10 text-xl">How it works</h2>
        <p className="mt-3 text-lg">
          Write, choose a date and confirm your email. Once sealed, the letter cannot be read or
          edited. At 9:00 AM in your time zone on the chosen date, it arrives in your inbox.
        </p>
        <h2 className="mt-10 text-xl">How it is protected</h2>
        <p className="mt-3 text-lg">
          Letters are encrypted in the database. The server must decrypt a letter to deliver it,
          so this is not end-to-end encryption. Letter text is never shown in an admin screen or
          included in logs.
        </p>
        <h2 className="mt-10 text-xl">If Dear Later ever closes</h2>
        <p className="mt-3 text-lg">
          We will give advance notice and make sure every sealed letter is sent or exported to
          its owner.
        </p>
      </article>
    </main>
  );
}
