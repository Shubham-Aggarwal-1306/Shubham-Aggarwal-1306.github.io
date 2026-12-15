"use client";

/** Name of the window event that asks the home page to walk the city after all. */
export const WALK_EVENT = "sa-walk";

/** "Walk the city anyway" in the light version's note. */
export default function WalkButton() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(WALK_EVENT))}>
      Walk the city anyway →
    </button>
  );
}
