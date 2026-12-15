"use client";

// The one control for sound, in the menu on every page: four level bars,
// flat and grey when off, moving green when on. Off by default, remembered
// across pages and visits. His words (Dec 15 2026): "change the placement of
// sound : on to a better place".
import { useSyncExternalStore } from "react";
import { sound } from "./soundStore";

type Props = {
  /** On a project page, the page's own sound, for the tooltip. */
  what?: string;
};

export default function SoundSwitch({ what }: Props) {
  const s = useSyncExternalStore(sound.subscribe, sound.get, sound.server);
  const tip = s.on
    ? `Sound is on${what ? `: ${what}` : ""}. Click to turn it off`
    : `Sound is off. Click to turn it on${what ? `: ${what}` : ""}`;
  return (
    <button
      className={s.on ? "snd is-on" : "snd"}
      type="button"
      aria-label="Sound"
      aria-pressed={s.on}
      title={tip}
      data-sound-switch=""
      onClick={() => sound.send({ type: "toggle" })}
    >
      <span aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
