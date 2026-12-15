import type { Metadata, Viewport } from "next";
import { SITE_URL, PERSON, KNOWS_ABOUT } from "@/lib/site";
import { PROFILE } from "@/content";
import { mono, sans } from "./fonts";
import "./tokens.css";
import "./globals.css";
import "./home.css";
import { Analytics } from "@vercel/analytics/next";
const TITLE = `${PERSON.name} — ${PERSON.title}`;
const DESCRIPTION = `${PROFILE.lede} Based in ${PERSON.location}. ${PROFILE.about}`;
const SHORT = `${PROFILE.tagline} in ${PERSON.location}. Backend lead on a live platform serving 20,000+ users.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  authors: [{ name: PERSON.name }],
  alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
  },
  openGraph: {
    type: "profile",
    siteName: PERSON.name,
    title: TITLE,
    description: SHORT,
    url: "/",
    locale: "en_US",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: SHORT,
    images: ["/og.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

const personLd = {
  "@context": "https://schema.org",
  "@type": "Person",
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
  sameAs: [PERSON.github, PERSON.linkedin],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${sans.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
        />
      </head>
      <body>{children}
      <Analytics/>
      </body>
    </html>
  );
}
