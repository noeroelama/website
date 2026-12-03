import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signInUrl } from "@website/auth";
import { DICTIONARIES, LANG_COOKIE, languageFrom } from "@/i18n/dictionaries";
import { getSignedInUser } from "@/server/session";
import { submissionsOf } from "@/server/submissions-wiring";
import type { Submission } from "@/server/submissions";
import { certificatePickup, certificatePickupEnabled } from "@/server/verification-wiring";
import { SettingsShell } from "../settings-shell";

export const metadata: Metadata = { title: "Certificates", robots: { index: false } };

export const instant = false;

type Dictionary = (typeof DICTIONARIES)[keyof typeof DICTIONARIES];
const word = (words: object, key: string) => (words as Record<string, string>)[key] ?? key;

/** The words of one row's state: each kind keeps its states in the dictionary of its own page. */
function stateText(d: Dictionary, row: Submission): string {
  switch (row.kind) {
    case "event":
      return word(d.events.statuses, row.state);
    case "recruitment":
      return `${word(d.recruitment.statuses, row.state)}${
        row.next ? ` · ${word(d.recruitment.actions, row.next)}` : ""
      }`;
    case "opportunity":
      return word(d.opportunities.statuses, row.state);
    case "loan":
      return word(d.inventory.mine.states, row.state);
    case "donation":
      return word(d.submissions.donationStates, row.state);
    case "form":
      return d.submissions.sent;
  }
}

export default async function CertificatesPage() {
  const user = await getSignedInUser();
  if (!user) redirect(signInUrl("", "/settings/certificates"));
  const [mine, certificates, jar] = await Promise.all([
    submissionsOf()(user.uid),
    // switched off when its secrets are not set (e.g. a local .env): the page still works
    certificatePickupEnabled() ? certificatePickup().own(user) : null,
    cookies(),
  ]);
  const language = languageFrom(jar.get(LANG_COOKIE)?.value);
  const dictionary = DICTIONARIES[language];
  const t = dictionary.submissions;
  return (
    <SettingsShell d={dictionary} tab="certificates">
      <p className="site-settings-hint">{t.certificatesHint}</p>
      {certificates === null ? (
        <p className="site-settings-hint">{t.certificatesOff}</p>
      ) : certificates.length === 0 ? (
        <p>{t.certificatesEmpty}</p>
      ) : (
        <ul>
          {certificates.map((c) => (
            <li key={c.number + c.activity}>
              {c.activity}
              {c.number ? ` · ${c.number}` : ""} —{" "}
              {c.href ? <a href={c.href}>{t.download}</a> : t.cancelled}
            </li>
          ))}
        </ul>
      )}
      <hr className="site-settings-rule" />
      <h2 className="site-settings-section-title">{t.title}</h2>
      {mine.length === 0 ? (
        <p className="site-settings-hint">{t.empty}</p>
      ) : (
        <ul>
          {mine.map((row) => (
            <li key={`${row.kind}:${row.id}`}>
              {t.kinds[row.kind]}: {row.href ? <a href={row.href}>{row.title}</a> : row.title} —{" "}
              {stateText(dictionary, row)}
              {row.detail ? ` · ${row.detail}` : ""} · {row.at.toLocaleDateString(language)}
              {row.ticketHref ? (
                <>
                  {" · "}
                  <a href={row.ticketHref}>{t.ticket}</a>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </SettingsShell>
  );
}
