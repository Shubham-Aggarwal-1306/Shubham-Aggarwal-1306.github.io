"use client";
import dynamic from "next/dynamic";

const LostWorld = dynamic(() => import("./LostWorld"), { ssr: false });

export default function LostScene() {
  return <LostWorld />;
}
