// The menu. On the home page its links land on the sections; elsewhere they
// go back to the home page and land there.
import { PROFILE, mailto } from "@/content";
import SoundSwitch from "@/components/sound/SoundSwitch";

type Props = {
  /** "" on the home page, "/" on every other page. */
  base: "" | "/";
  /** Jump to is on the home page only. */
  jump?: boolean;
  /** On a project page, its own sound, for the switch's tooltip. */
  sound?: string;
};

export default function SiteNav({ base, jump = false, sound }: Props) {
  return (
    <nav className="nav nav-live" aria-label="Main">
      <div className="shell">
        <a className="brand" href={base ? "/" : "#top"} aria-label={`${PROFILE.name}, home`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.svg" alt="" width={22} height={22} />
        </a>
        <a className="nl" href={`${base}#about`}>
          About
        </a>
        <a className="nl" href={`${base}#work`}>
          Work
        </a>
        <a className="nl" href={`${base}#contact`}>
          Contact
        </a>
        <span className="ctl">
          <SoundSwitch what={sound} />
          {jump && (
            <button
              className="jmp"
              type="button"
              data-jump-open=""
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K /"
            >
              Jump to <kbd>⌘K</kbd>
            </button>
          )}
        </span>
        <a className="sa-btn sa-btn-primary" href={mailto()}>
          Email me
        </a>
      </div>
    </nav>
  );
}
