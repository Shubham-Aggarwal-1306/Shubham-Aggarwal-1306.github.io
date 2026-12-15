// Holds the page still and at the top while the storm covers it. A wheel,
// swipe, key or tap asks to skip the storm; the page never moves under it.
// Shared by the home page and the project pages.

const SCROLL_KEYS = new Set([" ", "Spacebar", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
const MODIFIERS = new Set(["Shift", "Meta", "Control", "Alt"]);

/** Returns the function that lets the page go. */
export function holdPage(skip: () => void): () => void {
  try {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  } catch {}
  window.scrollTo(0, 0);
  const html = document.documentElement;
  html.classList.add("sa-lock");
  const stop = (e: Event) => {
    if (e.cancelable) e.preventDefault();
    skip();
  };
  const key = (e: KeyboardEvent) => {
    const onButton = (e.target as Element | null)?.closest?.("button");
    if (SCROLL_KEYS.has(e.key) && !onButton) e.preventDefault();
    if (!MODIFIERS.has(e.key)) skip();
  };
  const tap = () => skip();
  const pin = () => {
    if (window.scrollY !== 0) window.scrollTo(0, 0);
  };
  window.addEventListener("wheel", stop, { passive: false });
  window.addEventListener("touchmove", stop, { passive: false });
  window.addEventListener("keydown", key, true);
  window.addEventListener("pointerdown", tap, true);
  window.addEventListener("scroll", pin);
  return () => {
    html.classList.remove("sa-lock");
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchmove", stop);
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("pointerdown", tap, true);
    window.removeEventListener("scroll", pin);
  };
}
