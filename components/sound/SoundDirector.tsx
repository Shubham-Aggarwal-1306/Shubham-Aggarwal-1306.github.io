"use client";

// Plays the page's sound while the switch is on: the home page's places as
// the scroll crosses them, a project page's own bed, or the 404's static.
// Nothing plays until a click, tap or key press comes after sound is on, and
// everything fades out while the tab is in the background.
import { useEffect } from "react";
import { audible, homeMix, lostMix, pageMix, type Mix } from "@/lib/sound";
import { cameraAt, type Section } from "@/lib/sectionMap";
import { radio } from "@/components/home/radioStore";
import { createAudio, type Audio } from "./audio";
import { scene, sound } from "./soundStore";

export type SoundPlace = "home" | "lost" | "days-of-poker" | "finvault" | "x-ev" | "the-washee" | "ree-studio" | "lore-of-toons";

function sections(): Section[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-ch]")).map((el) => {
    const r = el.getBoundingClientRect();
    return { k: Number(el.dataset.ch), top: r.top + window.scrollY, height: r.height };
  });
}

export default function SoundDirector({ place }: { place: SoundPlace }) {
  useEffect(() => {
    let audio: Audio | null = null;
    let raf = 0;
    let playing = false;
    let secs: Section[] = [];
    let tsec = 0;
    let answerUntil = 0;

    const mix = (now: number): Mix => {
      if (place === "lost") return lostMix();
      if (place !== "home") {
        const m = pageMix({ cover: scene.cover, reading: window.scrollY > window.innerHeight * 0.4 });
        return { storm: m.storm, [place]: m.bed };
      }
      if (now - tsec > 800) {
        secs = sections();
        tsec = now;
      }
      return homeMix({ c: cameraAt(secs, window.scrollY, window.innerHeight), zoom: scene.zoom, cover: scene.cover, answering: now < answerUntil });
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!audio) return;
      audio.mix(mix(now));
      audio.tick();
    };

    // called inside the click, tap or key press, so the browser lets sound start
    const apply = () => {
      const want = audible(sound.get());
      if (want === playing) return;
      playing = want;
      if (want) {
        audio ??= createAudio();
        if (!audio) return;
        audio.mix(mix(performance.now()));
        audio.open(true);
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      } else {
        audio?.open(false);
        cancelAnimationFrame(raf);
      }
    };

    const offSound = sound.subscribe(apply);
    const gesture = (e: Event) => {
      // the switch sends its own event
      if ((e.target as Element | null)?.closest?.("[data-sound-switch]")) return;
      sound.send({ type: "gesture" });
    };
    const vis = () => sound.send({ type: "hidden", hidden: document.hidden });
    const thunder = () => {
      if (playing) audio?.play("thunder");
    };
    window.addEventListener("pointerdown", gesture, true);
    window.addEventListener("keydown", gesture, true);
    window.addEventListener("touchend", gesture, true);
    document.addEventListener("visibilitychange", vis);
    scene.thunder.add(thunder);

    // the radio's clicks, tuning sweep and TRANSMIT beep
    let last = radio.get();
    const offRadio =
      place === "home"
        ? radio.subscribe((s) => {
            const was = last;
            last = s;
            if (!playing || !audio) return;
            if (s.tx && !was.tx) {
              audio.play(s.st !== was.st ? "tune" : "click");
              audio.play("beep");
              answerUntil = performance.now() + 2500;
            } else if (s.err && !was.err) audio.play("click");
          })
        : undefined;

    apply();
    return () => {
      offSound();
      offRadio?.();
      window.removeEventListener("pointerdown", gesture, true);
      window.removeEventListener("keydown", gesture, true);
      window.removeEventListener("touchend", gesture, true);
      document.removeEventListener("visibilitychange", vis);
      scene.thunder.delete(thunder);
      cancelAnimationFrame(raf);
      audio?.dispose();
    };
  }, [place]);

  return null;
}
