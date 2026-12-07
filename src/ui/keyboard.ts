import { WONDERS, type Wonder } from "../wonders";

export interface KeyboardActions {
  onVisitWonder: (wonder: Wonder) => void;
  onEscape: () => void;
  onToggleTour: () => void;
  onToggleOrbit: () => void;
  onPostcard: () => void;
  onRealtimeSolar: () => void;
  onToggleTimelapse?: () => void;
  onToggleZen?: () => void;
  onToggleMinimize?: () => void;
  onToggleList?: () => void;
}

const KEY_MAP: Record<string, number> = {
  "0": 10,
  "-": 11,
  "=": 12,
  "+": 12,
  "[": 13,
  "]": 14,
  "\\": 15,
  ";": 16,
  "'": 17,
  ",": 18,
  ".": 19,
  "/": 20,
  "?": 20,
  j: 21,
  J: 21,
  k: 22,
  K: 22,
};

const SLIDER_NAVIGATION_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

export function setupKeyboardShortcuts(actions: KeyboardActions): () => void {
  const handler = (event: KeyboardEvent) => {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
      return;
    }
    if (target instanceof HTMLInputElement) {
      // Keep arrow/step keys for range sliders while allowing global shortcuts like R/O/Esc/Space to work normally
      if (target.type !== "range" || SLIDER_NAVIGATION_KEYS.has(event.key)) {
        return;
      }
    }

    if (event.code === "Space" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (!(target instanceof HTMLButtonElement) && !(target instanceof HTMLAnchorElement)) {
        event.preventDefault();
        actions.onToggleTimelapse?.();
      }
      return;
    }

    const key = event.key;
    const num = KEY_MAP[key] ?? Number(key);
    if (!isNaN(num) && num >= 1 && num <= WONDERS.length) {
      const wonder = WONDERS[num - 1];
      if (wonder) actions.onVisitWonder(wonder);
      return;
    }

    if (event.key === "Escape") {
      actions.onEscape();
      return;
    }

    if (event.key.toLowerCase() === "t" && !event.ctrlKey && !event.metaKey) {
      actions.onToggleTour();
      return;
    }

    if (event.key.toLowerCase() === "o" && !event.ctrlKey && !event.metaKey) {
      actions.onToggleOrbit();
      return;
    }

    if (event.key.toLowerCase() === "p" && !event.ctrlKey && !event.metaKey) {
      actions.onPostcard();
      return;
    }

    if (event.key.toLowerCase() === "r" && !event.ctrlKey && !event.metaKey) {
      actions.onRealtimeSolar();
      return;
    }

    if (event.key.toLowerCase() === "z" && !event.ctrlKey && !event.metaKey) {
      actions.onToggleZen?.();
      return;
    }

    if (event.key.toLowerCase() === "m" && !event.ctrlKey && !event.metaKey) {
      actions.onToggleMinimize?.();
      return;
    }

    if (event.key.toLowerCase() === "l" && !event.ctrlKey && !event.metaKey) {
      actions.onToggleList?.();
      return;
    }
  };

  window.addEventListener("keydown", handler);
  return () => {
    window.removeEventListener("keydown", handler);
  };
}
