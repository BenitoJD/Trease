import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${site.name} handles the information you share when you join our mailing list or contact the club.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="28 December 2026">
      <p>
        This policy explains what information {site.name} (“we”, “us”) collects through{" "}
        {site.domain}, why we collect it, and how you can ask us to remove it.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Email address</strong> — when you submit the “Join us” form, so we can reply to
          your enquiry about membership, courses or lane bookings.
        </li>
        <li>
          <strong>Membership interest</strong> — if you select a membership plan before joining,
          so we know which plan you are asking about.
        </li>
        <li>
          <strong>Basic technical data</strong> — our hosting provider may process standard
          request logs (such as IP address, browser type and time of request) to keep the site
          secure and available.
        </li>
      </ul>

      <h2>How we use it</h2>
      <p>
        We use your email address only to respond to your enquiry and, where you have asked us
        to, to share information about membership and courses. We do not sell your personal
        information.
      </p>

      <h2>Cookies and analytics</h2>
      <p>
        This website does not set advertising cookies and does not use third-party analytics
        trackers. Fonts and images are served from this site itself.
      </p>

      <h2>Where your information is stored</h2>
      <p>
        Form submissions are stored securely on our hosting infrastructure and are accessible
        only to club staff who need them to handle your enquiry. We keep them only for as long
        as needed.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask us for a copy of the information we hold about you, ask us to correct it, or
        ask us to delete it at any time. To do so, email{" "}
        <a href={`mailto:${site.email}`}>{site.email}</a> or message us on WhatsApp at{" "}
        <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer">
          {site.phoneDisplay}
        </a>
        .
      </p>

      <h2>Contact</h2>
      <p>Questions about this policy? Reach us directly:</p>
      <ul className="rl-legal__contact">
        <li>
          Email: <a href={`mailto:${site.email}`}>{site.email}</a>
        </li>
        <li>
          WhatsApp:{" "}
          <a href={site.whatsappUrl} target="_blank" rel="noopener noreferrer">
            {site.phoneDisplay}
          </a>
        </li>
      </ul>
    </LegalPage>
  );
}
