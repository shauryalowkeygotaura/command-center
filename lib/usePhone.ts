"use client";

import { useSyncExternalStore } from "react";

// A phone, not just a narrow window: touch is the main input and the short side
// of the SCREEN (not the window) is phone sized. A shrunk desktop window or a
// touchscreen laptop stays "not a phone".
const TOUCH = "(pointer: coarse)";
const read = () => window.matchMedia(TOUCH).matches && Math.min(window.screen.width, window.screen.height) < 600;

function subscribe(cb: () => void) {
  const m = window.matchMedia(TOUCH);
  m.addEventListener("change", cb);
  window.addEventListener("resize", cb); // foldables, or moving to another screen
  return () => {
    m.removeEventListener("change", cb);
    window.removeEventListener("resize", cb);
  };
}

export const usePhone = (): boolean => useSyncExternalStore(subscribe, read, () => false);
