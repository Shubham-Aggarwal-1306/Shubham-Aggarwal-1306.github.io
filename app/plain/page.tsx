import type { Metadata } from "next";
import PlainView from "@/components/home/PlainView";
import { PROFILE } from "@/content";

export const metadata: Metadata = {
  title: `${PROFILE.name}, plain view`,
  description: `${PROFILE.lede} Every fact on one quiet page, with no motion.`,
  alternates: { canonical: "/plain" },
};

export default function Plain() {
  return (
    <main>
      <PlainView />
    </main>
  );
}
