import { PageHeader } from "../components/page-header";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      <PageHeader />
      <article className="mx-auto mt-16 max-w-[640px] font-serif leading-[1.75]">
        <h1 className="text-3xl">Privacy</h1>
        <p className="mt-6 text-lg">
          Dear Later stores your email, time zone and encrypted letter. We do not sell personal
          data or use advertising trackers.
        </p>
        <h2 className="mt-10 text-xl">Letters</h2>
        <p className="mt-3 text-lg">
          Letter text is encrypted with AES-256-GCM using a separate key for each letter. The
          server must decrypt it to send the delivery email. It is not end-to-end encryption.
        </p>
        <h2 className="mt-10 text-xl">Your choices</h2>
        <p className="mt-3 text-lg">
          You may export or permanently delete your account data at any time once account access
          is available. Sealed letters remain unreadable to the account owner until delivery.
        </p>
        <h2 className="mt-10 text-xl">Care</h2>
        <p className="mt-3 text-lg">
          Letters are not read or monitored. If you are struggling or feel unsafe, contact a
          trusted person or a local crisis service. In an emergency, call your local emergency number.
        </p>
        <p className="mt-4">
          <a
            className="underline underline-offset-4"
            href="https://findahelpline.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Find a crisis helpline
          </a>
        </p>
        <p className="mt-8 text-sm text-muted">
          Please review this policy for the laws that apply to you, including India&apos;s DPDP Act
          and GDPR.
        </p>
      </article>
    </main>
  );
}
