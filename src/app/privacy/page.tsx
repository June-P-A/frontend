import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy · June AI",
};

// Public (see `proxy.ts`): Google asks for a privacy policy page before an app that uses Google Calendar can be
// published.
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6 text-sm leading-6">
      <h1 className="text-2xl font-semibold">Privacy policy</h1>
      <p>
        June is a personal assistant used by its owner only. There are no other accounts, and no data is sold or
        shared for advertising.
      </p>

      <h2 className="pt-2 text-lg font-semibold">Google Calendar</h2>
      <p>
        When the owner connects Google Calendar, June asks only for permission to see and change calendar events
        (the <code>calendar.events</code> scope). It uses that permission to list, add, change and delete events when
        the owner asks it to.
      </p>
      <p>
        June keeps only an encrypted refresh token in its database. Events are read from Google when needed and are
        not stored. To answer a request, event details may be sent to the AI model provider the owner has chosen.
      </p>
      <p>
        June&apos;s use of information received from Google APIs adheres to the{" "}
        <a
          className="underline"
          href="https://developers.google.com/terms/api-services-user-data-policy"
          rel="noreferrer"
          target="_blank"
        >
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2 className="pt-2 text-lg font-semibold">Removing access</h2>
      <p>
        Disconnect Google Calendar in June under Settings → Connections, which deletes the stored token and cancels
        it with Google, or remove June at{" "}
        <a className="underline" href="https://myaccount.google.com/permissions" rel="noreferrer" target="_blank">
          myaccount.google.com/permissions
        </a>
        .
      </p>
    </main>
  );
}
