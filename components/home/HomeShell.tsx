"use client";

// Everything on the home page that moves or answers the visitor: the storm
// curtain and its scroll lock, the menu, Jump to, landing on a section, and
// the light version. The words themselves are server HTML, passed in as
// children, so search engines, AI crawlers and screen readers have them from
// the first byte (fix 6, his pick Dec 15 2026).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { STORM, type StormPhase } from "@/lib/storm";
import { LIGHT, shouldShowLight, type LowPowerReason } from "@/lib/lightSwitch";
import Scene from "./Scene";
import JumpTo, { type JumpItem } from "./JumpTo";
import { land, settle, wanted } from "./land";
import type { StormControl } from "@/components/world/World";

type Props = {
  children: ReactNode;
  /** The menu, server-rendered. */
  nav: ReactNode;
  /** The plain view, shown in place of the walk on a slow device or without WebGL. */
  plain: ReactNode;
  jump: JumpItem[];
};

const SCROLL_KEYS = new Set([" ", "Spacebar", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
const MODIFIERS = new Set(["Shift", "Meta", "Control", "Alt"]);

const walkChosen = () => {
  try {
    return window.localStorage.getItem(LIGHT.walkKey) === "1";
  } catch {
    return false;
  }
};

export default function HomeShell({ children, nav, plain, jump }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const control = useRef<StormControl | null>(null);
  const [storm, setStorm] = useState(true);
  const [light, setLight] = useState(false);
  const [intro, setIntro] = useState(true);
  const [jumpOpen, setJumpOpen] = useState(false);
  const jumpFrom = useRef<Element | null>(null);
  const afterStorm = useRef<(() => void) | null>(null);
  const unlock = useRef<(() => void) | null>(null);
  const failsafe = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const skipped = useRef(false);

  const stormEnd = useCallback(() => {
    clearTimeout(failsafe.current);
    setStorm(false);
    if (unlock.current) {
      unlock.current();
      unlock.current = null;
    }
    const f = afterStorm.current;
    afterStorm.current = null;
    f?.();
  }, []);

  const skipStorm = useCallback(() => {
    if (skipped.current || !unlock.current) return;
    skipped.current = true;
    control.current?.skip();
  }, []);

  // ---- the storm: hold the page still and hidden until it has passed ----
  useEffect(() => {
    try {
      if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    } catch {}
    window.scrollTo(0, 0);
    const html = document.documentElement;
    html.classList.add("sa-lock");
    // a wheel, swipe, key or tap during the storm skips it; the page still never moves under it
    const stop = (e: Event) => {
      if (e.cancelable) e.preventDefault();
      skipStorm();
    };
    const key = (e: KeyboardEvent) => {
      const onButton = (e.target as Element | null)?.closest?.("button");
      if (SCROLL_KEYS.has(e.key) && !onButton) e.preventDefault();
      if (!MODIFIERS.has(e.key)) skipStorm();
    };
    const tap = () => skipStorm();
    const pin = () => {
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };
    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", tap, true);
    window.addEventListener("scroll", pin);
    unlock.current = () => {
      html.classList.remove("sa-lock");
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", tap, true);
      window.removeEventListener("scroll", pin);
    };
    // if the scene never starts, the page still opens
    failsafe.current = setTimeout(stormEnd, STORM.failsafeMs);
    // a section asked for by a link is landed on once the storm has passed
    const id = wanted();
    let stopSettle: (() => void) | undefined;
    if (id) afterStorm.current = () => (stopSettle = settle(id));
    return () => {
      afterStorm.current = null;
      stopSettle?.();
      stormEnd();
    };
  }, [skipStorm, stormEnd]);

  const onPhase = useCallback(
    (ph: StormPhase) => {
      if (ph === "cover") {
        clearTimeout(failsafe.current);
        failsafe.current = setTimeout(stormEnd, STORM.failsafeAfterStartMs);
      }
      if (ph === "clear") setStorm(false);
      if (ph === "done") stormEnd();
    },
    [stormEnd],
  );

  const onLowPower = useCallback((why: LowPowerReason) => {
    if (shouldShowLight(why, walkChosen())) setLight(true);
  }, []);

  const walk = useCallback(() => {
    try {
      window.localStorage.setItem(LIGHT.walkKey, "1");
    } catch {}
    setIntro(false);
    setLight(false);
  }, []);

  // ---- menu links, Jump to and the address bar land on a section's words ----
  useEffect(() => {
    const nav = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      const m = a?.getAttribute("href")?.match(/^\/?#([\w-]+)$/);
      const el = m && document.getElementById(m[1]);
      if (!el) return;
      e.preventDefault();
      land(el, true);
    };
    const hash = () => {
      const el = document.getElementById(window.location.hash.slice(1));
      if (el) land(el, true);
    };
    document.addEventListener("click", nav, true);
    window.addEventListener("hashchange", hash);
    return () => {
      document.removeEventListener("click", nav, true);
      window.removeEventListener("hashchange", hash);
    };
  }, []);

  const openJump = useCallback(() => {
    jumpFrom.current = document.activeElement;
    setJumpOpen(true);
  }, []);
  const closeJump = useCallback(() => {
    setJumpOpen(false);
    const f = jumpFrom.current as HTMLElement | null;
    jumpFrom.current = null;
    f?.focus?.({ preventScroll: true });
  }, []);

  // Jump to opens with Ctrl or Cmd + K, or /
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        openJump();
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        openJump();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [openJump]);

  // the menu's Jump to button
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("[data-jump-open]")) openJump();
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [openJump]);

  const cls = ["site", "is-live", storm && "is-storm", light && "is-light"].filter(Boolean).join(" ");

  return (
    <div className={cls} ref={root}>
      <a className="skipc" href="#top">
        Skip to content
      </a>
      {!light && (
        <div className="w-live">
          <Scene intro={intro} onPhase={onPhase} onLowPower={onLowPower} control={control} root={root} />
        </div>
      )}
      <div className="veil is-fixed" style={{ zIndex: 0 }} />
      {nav}
      {storm && (
        <button className="skipi" type="button" onClick={skipStorm}>
          Skip intro
        </button>
      )}
      {light && (
        <div className="lightv">
          <div className="shell">
            <div className="lightb" role="status">
              <span>Showing the light version on this device, so the page stays quick.</span>
              <button type="button" onClick={walk}>
                Walk the city anyway →
              </button>
            </div>
          </div>
          {plain}
        </div>
      )}
      {jumpOpen && <JumpTo items={jump} onClose={closeJump} />}
      <div className="home">{children}</div>
    </div>
  );
}
