// schema.org record for the page head: who the site is about and the site
// itself, linked by @id so search and AI engines join the two.
import { KNOWS_ABOUT, PERSON, SITE_URL } from "./site";

const PERSON_ID = `${SITE_URL}/#person`;

export function siteLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: PERSON.name,
        jobTitle: PERSON.title,
        email: `mailto:${PERSON.email}`,
        url: `${SITE_URL}/`,
        image: `${SITE_URL}/og.png`,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Delhi",
          addressCountry: "IN",
        },
        worksFor: {
          "@type": "Organization",
          name: "Daffodil Unthinkable Software Corporation",
        },
        alumniOf: {
          "@type": "CollegeOrUniversity",
          name: "Kurukshetra University",
        },
        knowsAbout: KNOWS_ABOUT,
        sameAs: [
          PERSON.github,
          PERSON.linkedin,
          PERSON.medium,
          PERSON.x,
          PERSON.leetcode,
          PERSON.codechef,
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: PERSON.name,
        inLanguage: "en",
        publisher: { "@id": PERSON_ID },
      },
    ],
  };
}
