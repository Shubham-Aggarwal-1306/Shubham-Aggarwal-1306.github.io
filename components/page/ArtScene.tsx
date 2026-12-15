"use client";

// The art piece is drawn only in the browser, after the words are on screen.
import dynamic from "next/dynamic";

const ArtWorld = dynamic(() => import("./ArtWorld"), { ssr: false });

export default ArtWorld;
