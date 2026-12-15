"use client";
// LinkedIn recommendations as a message window below the award flags
// (his words, Dec 15 2026: "use message dialogs instead"; "add it below the
// regonition in flags with it being horizontal not vertical"). Word for word
// from the content module; Read all swaps the excerpt for the full text.
import { useState } from "react";
import { RECOMMENDATIONS, type Recommendation } from "@/content";
import { PERSON } from "@/lib/site";

const ext = { target: "_blank", rel: "noopener" } as const;

function Message({ r }: { r: Recommendation }) {
  const [open, setOpen] = useState(false);
  const id = `${r.id}-text`;
  return (
    <li className="msg">
      <span className="av" aria-hidden="true">
        {r.initials}
      </span>
      <div>
        <p className="who">
          {r.name}
          <time>{r.date}</time>
        </p>
        <p className="role">{r.relation}</p>
        <blockquote className="bub" id={id}>
          <p>“{open ? r.text : r.excerpt}”</p>
          <button className="more" type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
            {open ? "Show less ↑" : "Read all ↓"}
          </button>
        </blockquote>
        <p className="mfoot">
          <span className="tag">{r.context}</span>
          <a href={PERSON.linkedin} {...ext}>
            on LinkedIn ↗
          </a>
        </p>
      </div>
    </li>
  );
}

export default function Recommendations() {
  const n = RECOMMENDATIONS.length;
  return (
    <aside className="msgw rv" aria-label="Recommendations from LinkedIn">
      <p className="msgw-h">
        <span className="dot" aria-hidden="true" />
        <b>~/recommendations</b>
        <span className="n">{n} messages · LinkedIn</span>
      </p>
      <ol className="msgs">
        {RECOMMENDATIONS.map((r) => (
          <Message key={r.id} r={r} />
        ))}
      </ol>
      <p className="msgw-f">
        <span>› {n} recommendations on LinkedIn</span>
        <a href={PERSON.linkedin} {...ext}>
          Read them ↗
        </a>
      </p>
    </aside>
  );
}
