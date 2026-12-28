import { Home } from "@/components/Home";
import { footer, plans, site } from "@/lib/content";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SportsClub",
  name: site.name,
  url: site.url,
  email: site.email,
  telephone: site.phoneE164,
  description: site.description,
  logo: `${site.url}/icon.svg`,
  image: `${site.url}/media/hero.jpg`,
  sport: ["10m Air Rifle", "10m Air Pistol"],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: site.email,
    telephone: site.phoneE164,
    url: site.whatsappUrl,
  },
  sameAs: footer.social.links.map((link) => link.href),
  makesOffer: plans.list.map((plan) => ({
    "@type": "Offer",
    name: plan.name,
    description: `${plan.sub} — ${plan.price} ${plan.period}`,
    priceCurrency: "INR",
    price: plan.price.replace(/[^0-9.]/g, ""),
  })),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Home />
    </>
  );
}
