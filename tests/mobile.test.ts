import { describe, expect, it, vi } from "vitest";
import { setupMobileInteractions } from "../src/ui/mobile";

function createMockEl(extra: Record<string, any> = {}) {
  const listeners: Record<string, Function[]> = {};
  const classes = new Set<string>();
  return {
    scrollTop: 0,
    style: {} as Record<string, string>,
    classList: {
      add: (...cs: string[]) => cs.forEach((c) => classes.add(c)),
      remove: (...cs: string[]) => cs.forEach((c) => classes.delete(c)),
      toggle: (c: string) => (classes.has(c) ? classes.delete(c) : classes.add(c)),
      contains: (c: string) => classes.has(c),
    },
    addEventListener: (ev: string, fn: Function) => {
      listeners[ev] = listeners[ev] || [];
      listeners[ev].push(fn);
    },
    removeEventListener: vi.fn(),
    emit: (ev: string, payload: any = {}) => {
      listeners[ev]?.forEach((fn) => fn(payload));
    },
    click: () => listeners["click"]?.forEach((fn) => fn({ stopPropagation: vi.fn() })),
    ...extra,
  } as any;
}

describe("Mobile & Panel Toggle Interactions", () => {
  it("delegates list toggle and collapse through single callbacks without double-toggling", () => {
    const panelEl = createMockEl();
    panelEl.classList.add("mobile-hidden");

    const togglePanel = () => {
      if (panelEl.classList.contains("collapsed") || panelEl.classList.contains("mobile-hidden")) {
        panelEl.classList.remove("collapsed", "mobile-hidden");
        panelEl.classList.add("mobile-open");
      } else {
        panelEl.classList.add("collapsed", "mobile-hidden");
        panelEl.classList.remove("mobile-open");
      }
    };
    const collapsePanel = () => {
      panelEl.classList.add("collapsed", "mobile-hidden");
      panelEl.classList.remove("mobile-open");
    };

    const btnMobileList = createMockEl();
    const btnPanelClose = createMockEl();

    const cleanup = setupMobileInteractions({
      panelEl,
      detailEl: createMockEl(),
      viewerEl: createMockEl(),
      btnMobileList,
      btnPanelClose,
      panelGrabber: createMockEl(),
      detailGrabber: createMockEl(),
      detailClose: createMockEl(),
      sheetExpandHint: createMockEl(),
      onFlyToSpace: vi.fn(),
      onTogglePanel: togglePanel,
      onCollapsePanel: collapsePanel,
    });

    btnMobileList.click();
    expect(panelEl.classList.contains("mobile-open")).toBe(true);
    expect(panelEl.classList.contains("mobile-hidden")).toBe(false);

    btnPanelClose.click();
    expect(panelEl.classList.contains("mobile-open")).toBe(false);
    expect(panelEl.classList.contains("mobile-hidden")).toBe(true);
    expect(panelEl.classList.contains("collapsed")).toBe(true);

    cleanup();
  });

  it("collapses the landmark panel on downward swipe from header or top of list, but not when list is scrolled", () => {
    (globalThis as any).window = { innerWidth: 390 };
    (globalThis as any).document = { body: { classList: { contains: () => false } } };

    const listEl = { scrollTop: 0 };
    const panelEl = createMockEl({
      querySelector: (sel: string) => (sel === "#wonder-list" ? listEl : null),
    });
    const onCollapsePanel = vi.fn(() => {
      panelEl.classList.add("mobile-hidden", "collapsed");
    });

    const cleanup = setupMobileInteractions({
      panelEl,
      detailEl: createMockEl(),
      viewerEl: createMockEl(),
      btnMobileList: createMockEl(),
      btnPanelClose: createMockEl(),
      panelGrabber: createMockEl(),
      detailGrabber: createMockEl(),
      detailClose: createMockEl(),
      sheetExpandHint: createMockEl(),
      onFlyToSpace: vi.fn(),
      onCollapsePanel,
    });

    // When list is scrolled down, swiping down on list should NOT dismiss panel
    listEl.scrollTop = 120;
    panelEl.emit("touchstart", {
      touches: [{ clientX: 180, clientY: 450 }],
      target: { closest: () => null },
    });
    panelEl.emit("touchend", { changedTouches: [{ clientX: 180, clientY: 580 }] });
    expect(onCollapsePanel).not.toHaveBeenCalled();

    // When list is at top (scrollTop === 0), swiping down dismisses panel
    listEl.scrollTop = 0;
    panelEl.emit("touchstart", {
      touches: [{ clientX: 180, clientY: 450 }],
      target: { closest: () => null },
    });
    panelEl.emit("touchmove", {
      touches: [{ clientX: 180, clientY: 510 }],
      cancelable: true,
      preventDefault: vi.fn(),
    });
    panelEl.emit("touchend", { changedTouches: [{ clientX: 180, clientY: 580 }] });
    expect(onCollapsePanel).toHaveBeenCalledTimes(1);

    cleanup();
  });

  it("does not falsely collapse expanded detail sheet when scrolling back to top from scrolled content", () => {
    (globalThis as any).window = { innerWidth: 390 };
    const detailEl = createMockEl();
    detailEl.classList.add("mobile-expanded");

    const cleanup = setupMobileInteractions({
      panelEl: createMockEl(),
      detailEl,
      viewerEl: createMockEl(),
      btnMobileList: createMockEl(),
      btnPanelClose: createMockEl(),
      panelGrabber: createMockEl(),
      detailGrabber: createMockEl(),
      detailClose: createMockEl(),
      sheetExpandHint: createMockEl(),
      onFlyToSpace: vi.fn(),
    });

    // Start scrolled down at 120 -> scroll back to 0 during gesture -> should stay expanded
    detailEl.scrollTop = 120;
    detailEl.emit("touchstart", {
      touches: [{ clientX: 150, clientY: 300 }],
      target: { closest: () => null },
    });
    detailEl.scrollTop = 0;
    detailEl.emit("touchend", { changedTouches: [{ clientX: 150, clientY: 420 }] });
    expect(detailEl.classList.contains("mobile-expanded")).toBe(true);

    // Start already at top (scrollTop === 0) -> swipe down -> collapses to mobile-peek
    detailEl.scrollTop = 0;
    detailEl.emit("touchstart", {
      touches: [{ clientX: 150, clientY: 300 }],
      target: { closest: () => null },
    });
    detailEl.emit("touchend", { changedTouches: [{ clientX: 150, clientY: 420 }] });
    expect(detailEl.classList.contains("mobile-peek")).toBe(true);
    expect(detailEl.classList.contains("mobile-expanded")).toBe(false);

    cleanup();
  });

  it("dismisses initially open mobile panel on blank canvas tap, but ignores globe drag gestures", () => {
    (globalThis as any).window = { innerWidth: 390 };
    (globalThis as any).document = { body: { classList: { contains: () => false } } };

    const panelEl = createMockEl();
    const viewerEl = createMockEl();
    const onCollapsePanel = vi.fn(() => panelEl.classList.add("mobile-hidden"));

    const cleanup = setupMobileInteractions({
      panelEl,
      detailEl: createMockEl(),
      viewerEl,
      btnMobileList: createMockEl(),
      btnPanelClose: createMockEl(),
      panelGrabber: createMockEl(),
      detailGrabber: createMockEl(),
      detailClose: createMockEl(),
      sheetExpandHint: createMockEl(),
      onFlyToSpace: vi.fn(),
      onCollapsePanel,
    });

    // Drag gesture (>10px) should NOT dismiss panel
    viewerEl.emit("pointerdown", { clientX: 100, clientY: 150 });
    viewerEl.emit("pointermove", { clientX: 160, clientY: 160 });
    viewerEl.click();
    expect(onCollapsePanel).not.toHaveBeenCalled();

    // Clean tap should dismiss initially open panel even without mobile-open class
    viewerEl.emit("pointerdown", { clientX: 100, clientY: 150 });
    viewerEl.click();
    expect(onCollapsePanel).toHaveBeenCalledTimes(1);

    cleanup();
  });
});
