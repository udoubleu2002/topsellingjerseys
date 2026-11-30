import { abs, site } from "./config";

/** The site as a publisher. Full entity on the homepage; other pages point to it by @id. */
export const organizationId = abs("/#organization");

export const organization = {
  "@type": "Organization",
  "@id": organizationId,
  name: site.name,
  url: abs("/"),
  logo: { "@type": "ImageObject", url: abs("/logo.png"), width: 480, height: 206 },
  email: site.contactEmail,
  description: "Ranks the best-selling sports jerseys in the NFL, NBA, WNBA, MLB, NHL and MLS from published sales lists, each with its source and date.",
  contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: site.contactEmail, url: abs("/contact/") },
};

/** Short reference used as author or publisher on articles. */
export const organizationRef = { "@type": "Organization", "@id": organizationId, name: site.name, url: abs("/") };
