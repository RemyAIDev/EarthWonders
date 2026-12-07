import { describe, expect, it, vi } from "vitest";
import { setupKeyboardShortcuts } from "../src/ui/keyboard";

class FakeInputElement {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
}

class FakeButtonElement {}

function installMockDomGlobals() {
  const prev = {
    window: (globalThis as any).window,
    HTMLInputElement: (globalThis as any).HTMLInputElement,
    HTMLTextAreaElement: (globalThis as any).HTMLTextAreaElement,
    HTMLSelectElement: (globalThis as any).HTMLSelectElement,
    HTMLButtonElement: (globalThis as any).HTMLButtonElement,
    HTMLAnchorElement: (globalThis as any).HTMLAnchorElement,
  };
  const listeners = new Map<string, (e: any) => void>();
  (globalThis as any).window = {
    addEventListener: (type: string, fn: (e: any) => void) => listeners.set(type, fn),
    removeEventListener: (type: string) => listeners.delete(type),
  };
  (globalThis as any).HTMLInputElement = FakeInputElement;
  (globalThis as any).HTMLTextAreaElement = class {};
  (globalThis as any).HTMLSelectElement = class {};
  (globalThis as any).HTMLButtonElement = FakeButtonElement;
  (globalThis as any).HTMLAnchorElement = class {};
  return {
    listeners,
    restore: () => {
      (globalThis as any).window = prev.window;
      (globalThis as any).HTMLInputElement = prev.HTMLInputElement;
      (globalThis as any).HTMLTextAreaElement = prev.HTMLTextAreaElement;
      (globalThis as any).HTMLSelectElement = prev.HTMLSelectElement;
      (globalThis as any).HTMLButtonElement = prev.HTMLButtonElement;
      (globalThis as any).HTMLAnchorElement = prev.HTMLAnchorElement;
    },
  };
}

describe("Keyboard Shortcuts Boundary Handling", () => {
  it("allows global shortcuts like R/O/Esc/Space while a range slider is focused, while preserving slider arrow keys", () => {
    const { listeners, restore } = installMockDomGlobals();
    try {
      const onRealtimeSolar = vi.fn();
      const onToggleOrbit = vi.fn();
      const onEscape = vi.fn();
      const onToggleTimelapse = vi.fn();

      const cleanup = setupKeyboardShortcuts({
        onVisitWonder: vi.fn(),
        onEscape,
        onToggleTour: vi.fn(),
        onToggleOrbit,
        onPostcard: vi.fn(),
        onRealtimeSolar,
        onToggleTimelapse,
      });

      const keydown = listeners.get("keydown")!;
      const rangeTarget = new FakeInputElement("range");
      const textTarget = new FakeInputElement("text");
      const buttonTarget = new FakeButtonElement();

      // Arrow keys should not trigger global shortcuts while a range slider is focused
      keydown({ target: rangeTarget, key: "ArrowRight", code: "ArrowRight", preventDefault: vi.fn() });

      // R / O / Esc / Space should still trigger normally while a range slider is focused
      keydown({ target: rangeTarget, key: "r", code: "KeyR", preventDefault: vi.fn() });
      keydown({ target: rangeTarget, key: "o", code: "KeyO", preventDefault: vi.fn() });
      keydown({ target: rangeTarget, key: "Escape", code: "Escape", preventDefault: vi.fn() });
      const spaceEvt = { target: rangeTarget, key: " ", code: "Space", preventDefault: vi.fn() };
      keydown(spaceEvt);

      expect(onRealtimeSolar).toHaveBeenCalledTimes(1);
      expect(onToggleOrbit).toHaveBeenCalledTimes(1);
      expect(onEscape).toHaveBeenCalledTimes(1);
      expect(onToggleTimelapse).toHaveBeenCalledTimes(1);
      expect(spaceEvt.preventDefault).toHaveBeenCalledTimes(1);

      // Space should not be intercepted on regular text inputs or buttons
      keydown({ target: textTarget, key: "r", code: "KeyR", preventDefault: vi.fn() });
      keydown({ target: buttonTarget, key: " ", code: "Space", preventDefault: vi.fn() });
      expect(onRealtimeSolar).toHaveBeenCalledTimes(1);
      expect(onToggleTimelapse).toHaveBeenCalledTimes(1);

      cleanup();
    } finally {
      restore();
    }
  });

  it("toggles the side panel on L/l key without triggering wonder navigation", () => {
    const { listeners, restore } = installMockDomGlobals();
    try {
      const onVisitWonder = vi.fn();
      const onToggleList = vi.fn();
      const cleanup = setupKeyboardShortcuts({
        onVisitWonder,
        onEscape: vi.fn(),
        onToggleTour: vi.fn(),
        onToggleOrbit: vi.fn(),
        onPostcard: vi.fn(),
        onRealtimeSolar: vi.fn(),
        onToggleList,
      });

      const keydown = listeners.get("keydown")!;
      keydown({ target: {}, key: "l", code: "KeyL", preventDefault: vi.fn() });
      keydown({ target: {}, key: "L", code: "KeyL", preventDefault: vi.fn() });

      expect(onToggleList).toHaveBeenCalledTimes(2);
      expect(onVisitWonder).not.toHaveBeenCalled();

      cleanup();
    } finally {
      restore();
    }
  });
});
