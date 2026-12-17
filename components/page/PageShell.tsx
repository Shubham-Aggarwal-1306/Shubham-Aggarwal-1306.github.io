"use client";

// Everything on a project page that moves: the storm curtain and its scroll
// lock, and the art piece behind the words. The words are server HTML, passed
// in as children, so they are there from the first byte.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { STORM, type StormPhase } from "@/lib/storm";
import { reducedMotion } from "@/lib/motion";
import { holdPage } from "@/components/home/hold";
import type { ArtKey } from "@/components/world/art";
import ArtScene from "./ArtScene";
import SoundDirector from "@/components/sound/SoundDirector";
import type { StormControl } from "./ArtWorld";

type Props = { art: ArtKey; nav: ReactNode; children: ReactNode };

export default function PageShell({ art, nav, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const control = useRef<StormControl | null>(null);
  const [storm, setStorm] = useState(true);
  const [nogl, setNogl] = useState(false);
  const unlock = useRef<(() => void) | null>(null);
  const failsafe = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const skipped = useRef(false);

  const stormEnd = useCallback(() => {
    clearTimeout(failsafe.current);
    setStorm(false);
    unlock.current?.();
    unlock.current = null;
  }, []);

  const skipStorm = useCallback(() => {
    if (skipped.current || !unlock.current) return;
    skipped.current = true;
    control.current?.skip();
  }, []);

  // the storm: hold the page still and hidden until it has passed
  useEffect(() => {
    // reduced motion: no curtain, so the page is not held and opens at once
    const still = reducedMotion();
    unlock.current = still ? null : holdPage(skipStorm);
    // if the scene never starts, the page still opens
    failsafe.current = setTimeout(stormEnd, still ? 0 : STORM.failsafeMs);
    return () => stormEnd();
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
  const onNoGl = useCallback(() => setNogl(true), []);

  const cls = ["site", "is-live", storm && "is-storm", nogl && "no-gl"].filter(Boolean).join(" ");

  return (
    <div className={cls} ref={root}>
      <a className="skipc" href="#built">
        Skip to content
      </a>
      {!nogl && <ArtScene art={art} onPhase={onPhase} onNoGl={onNoGl} control={control} root={root} />}
      <div className="veil is-fixed" style={{ zIndex: 0 }} />
      <SoundDirector place={art} />
      {nav}
      {storm && (
        <button className="skipi" type="button" onClick={skipStorm}>
          Skip intro
        </button>
      )}
      <div className="home">{children}</div>
    </div>
  );
}
