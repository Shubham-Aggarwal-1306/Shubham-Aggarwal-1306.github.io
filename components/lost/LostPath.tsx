"use client";
// The address the visitor asked for, shown on the radio screen. The page is
// built ahead of time, so the address is read in the browser.
import { useEffect, useState } from "react";

export default function LostPath() {
  const [path, setPath] = useState("/that-page");
  useEffect(() => {
    const p = decodeURIComponent(window.location.pathname || "/that-page");
    setPath(p.length > 60 ? `${p.slice(0, 57)}…` : p);
  }, []);
  return <>{path}</>;
}
