"use client";

import { useEffect, useRef, useState } from "react";

export type JumpItem = { t: string; k: "section" | "page"; href: string };

type Props = { items: JumpItem[]; onClose(): void };

/** Jump to: a filtered list of sections and pages (fix 8, his pick Dec 15 2026). */
export default function JumpTo({ items, onClose }: Props) {
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const shown = items.filter((j) => !q || j.t.toLowerCase().includes(q.toLowerCase()));
  const first = () => list.current?.querySelector<HTMLAnchorElement>("a");
  return (
    <div
      className="jump-back"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="jump" role="dialog" aria-modal="true" aria-label="Jump to">
        <div className="jump-in">
          <span aria-hidden="true">›</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                first()?.click();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                first()?.focus();
              }
            }}
            placeholder="Jump to a section or page"
            aria-label="Jump to a section or page"
            autoComplete="off"
          />
        </div>
        <ul ref={list}>
          {shown.map((j) => (
            <li key={j.href}>
              <a href={j.href} onClick={onClose}>
                {j.t}
                <small>{j.k}</small>
              </a>
            </li>
          ))}
        </ul>
        <div className="jump-f">
          <span>enter to go · esc to close</span>
          <span>⌘K or /</span>
        </div>
      </div>
    </div>
  );
}
