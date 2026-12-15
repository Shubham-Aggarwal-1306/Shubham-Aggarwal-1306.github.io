"use client";

// The city is drawn only in the browser, after the words are on screen.
import dynamic from "next/dynamic";

const World = dynamic(() => import("@/components/world/World"), { ssr: false });

export default World;
