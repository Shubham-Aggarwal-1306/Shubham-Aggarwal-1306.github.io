import type { Metadata } from "next";
import PlainView from "@/components/home/PlainView";
import { PROFILE } from "@/content";

const TITLE = `${PROFILE.name}, plain view`;
const DESCRIPTION = `${PROFILE.lede} Every fact on one quiet page, with no motion.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/plain", types: { "text/markdown": "/plain.md" } },
  openGraph: {
    type: "profile",
    siteName: PROFILE.name,
    title: TITLE,
    description: DESCRIPTION,
    url: "/plain",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: TITLE }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og.png"] },
};

export default function Plain() {
  return (
    <main>
      <PlainView />
    </main>
  );
}
