// Landing on a section's words: from a menu link, Jump to, the address bar,
// or a link on another page that opens home at a section.
import { consoleLanding, landingTop } from "@/lib/sectionMap";
import { reducedMotion } from "@/lib/motion";

/** Another page leaves the section here when the hash would not survive. */
export const LAND_KEY = "sa-land";

export function land(el: HTMLElement, smooth: boolean) {
  const vh = window.innerHeight;
  const sy = window.scrollY;
  const r = el.getBoundingClientRect();
  let y = 0;
  if (el.hasAttribute("data-console")) {
    // the console lands where the camera has reached the radio
    y = consoleLanding({ top: r.top + sy, height: r.height }, vh);
  } else if (el.id !== "top") {
    const words = (el.querySelector(".shell") as HTMLElement | null) ?? el;
    const wr = words.getBoundingClientRect();
    y = landingTop({ top: r.top + sy, height: r.height, wordsTop: wr.top + sy, wordsHeight: wr.height }, vh);
  }
  window.scrollTo({ top: y, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
  try {
    window.history.replaceState(null, "", `#${el.id}`);
  } catch {}
}

/** The section the visitor came for: the hash, or one left by another page in the last 30 s. */
export function wanted(): string {
  let id = window.location.hash.slice(1);
  for (const get of [() => window.sessionStorage, () => window.localStorage]) {
    try {
      const store = get();
      const raw = store.getItem(LAND_KEY);
      if (!raw) continue;
      store.removeItem(LAND_KEY);
      const o = JSON.parse(raw) as { id?: string; t?: number };
      if (!id && o && Date.now() - (o.t ?? 0) < 30000) id = String(o.id ?? "");
    } catch {}
  }
  return /^[\w-]+$/.test(id) && id !== "top" ? id : "";
}

/** Waits until the section exists and the page has stopped growing, then lands on it. */
export function settle(id: string): () => void {
  let n = 0;
  let last = -1;
  let same = 0;
  let t1: ReturnType<typeof setTimeout> | undefined;
  let t2: ReturnType<typeof setTimeout> | undefined;
  const tick = () => {
    n++;
    const el = document.getElementById(id);
    const h = document.documentElement.scrollHeight;
    same = el && h === last ? same + 1 : 0;
    last = h;
    if (el && ((same >= 3 && n >= 4) || n >= 40)) {
      land(el, false);
      t2 = setTimeout(() => {
        const again = document.getElementById(id);
        if (again) land(again, false);
      }, 900);
      return;
    }
    if (n < 40) t1 = setTimeout(tick, 150);
  };
  tick();
  return () => {
    clearTimeout(t1);
    clearTimeout(t2);
  };
}
