"use client";

// The radio as plain HTML controls, for keyboards and screen readers. It is
// visually hidden while the 3D set in the hut is drawn; both drive one state
// (components/home/radioStore.ts), and focus here lights the 3D parts.
import { useSyncExternalStore } from "react";
import { consoleLanding } from "@/lib/sectionMap";
import { STATIONS, type Source } from "@/lib/radio";
import { radio } from "./radioStore";

// The three answer states from the radio states board (design canvas)
const TAG: Record<Source, string> = {
  live: "live · written just now",
  log: "from the log · asked before",
  offline: "offline · saved answer",
};

/** Keyboard focus coming in from outside brings the camera to the radio. */
function bringIntoView(el: HTMLElement) {
  const sec = el.closest<HTMLElement>("[data-console]");
  if (!sec) return;
  const r = sec.getBoundingClientRect();
  const vh = window.innerHeight;
  const top = r.top + window.scrollY;
  const qq = (window.scrollY - top) / Math.max(1, r.height - vh);
  if (qq >= 0.4 && qq <= 0.86) return;
  window.scrollTo({ top: consoleLanding({ top, height: r.height }, vh), behavior: "auto" });
}

export default function Radio() {
  const s = useSyncExternalStore(radio.subscribe, radio.get, radio.get);
  return (
    <div
      className={`radio is-sr${s.tx ? " is-tx" : ""}${s.rx ? " is-rx" : ""}`}
      data-radio=""
      onFocus={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) bringIntoView(e.currentTarget);
      }}
    >
      <div className="r-body">
        <div className="r-top">
          <span className="r-name">SA-06 · radio hut</span>
          <span className="r-head">{s.rx ? "RX · receiving" : "RX · answers from this page only"}</span>
        </div>
        <div className="r-dial" aria-hidden="true">
          <div className="r-scale">
            {STATIONS.map((st) => (
              <span key={st.key}>{st.dial}</span>
            ))}
          </div>
          <div className={`r-needle st${s.st}`} />
        </div>
        <div className="r-screen" aria-live="polite" aria-busy={s.rx || undefined} data-radio-screen="">
          {s.log.map((m) => (
            <p key={m.n} className={m.q ? "q" : "a"}>
              {m.src && (
                <span className={`r-tag is-${m.src}`} data-src={m.src}>
                  {TAG[m.src]}
                </span>
              )}
              {m.t}
            </p>
          ))}
        </div>
        <div className="r-presets">
          <span className="r-lab">presets</span>
          {STATIONS.map((st, i) => (
            <button
              key={st.key}
              type="button"
              className="r-btn"
              data-preset={i}
              aria-label={`Tune to ${st.key}`}
              disabled={s.rx}
              onClick={() => radio.tune(i)}
            >
              {st.key}
            </button>
          ))}
        </div>
        <div className={`r-tx${s.err ? " is-error" : ""}`}>
          <span className="r-tx-l" aria-hidden="true">
            TX ›
          </span>
          <input
            value={s.q}
            onChange={(e) => radio.type(e.target.value)}
            readOnly={s.rx}
            maxLength={200}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                radio.send();
              }
            }}
            placeholder="ask about my work"
            aria-label="Ask the radio about my work"
            aria-invalid={s.err || undefined}
            data-radio-in=""
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="button" className="r-key" data-radio-key="" disabled={s.rx} onClick={() => radio.send()}>
            transmit
          </button>
        </div>
        <div className="r-foot">
          <span>Answers are written by Claude from this page. Questions are kept only in the answer log, never with who asked.</span>
        </div>
      </div>
    </div>
  );
}
