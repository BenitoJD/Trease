import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: `Terms for using the ${site.name} website and enquiring about memberships, courses and lane bookings.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="28 December 2026">
      <p>
        By using {site.domain} you agree to these terms. If you do not agree, please do not use
        the website.
      </p>

      <h2>About this website</h2>
      <p>
        {site.name} provides information about 10m air rifle and 10m air pistol shooting, our
        facilities, courses, coaching and club memberships. Website content is provided for
        general information and may change without notice.
      </p>

      <h2>Memberships, prices and bookings</h2>
      <p>
        Membership plans, prices and session times shown on the website are indicative and
        subject to availability and confirmation by the club. Submitting the “Join us” form is
        an enquiry, not a confirmed booking or a binding contract. We will contact you to
        confirm details.
      </p>

      <h2>Range safety</h2>
      <p>
        All shooting activity at {site.name} takes place under club supervision and in line with
        our range safety rules and applicable law. Information on this website is not a
        substitute for a safety briefing from a qualified range officer.
      </p>

      <h2>Acceptable use</h2>
      <p>
        You agree not to misuse this website — including attempting to disrupt it, gain
        unauthorised access, or submit false or misleading information through our forms.
      </p>

      <h2>Intellectual property and photography</h2>
      <p>
        The {site.name} name, logo and website design belong to the club. Some photographs are
        used under Creative Commons licences and are credited in our image credits file in the
        repository for this site.
      </p>

      <h2>External links</h2>
      <p>
        Where we link to third-party sites or social media, we are not responsible for their
        content or privacy practices.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms? Reach us directly:</p>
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
