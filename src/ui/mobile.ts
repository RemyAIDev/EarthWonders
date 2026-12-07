export interface MobileInteractionsConfig {
  panelEl: HTMLElement | null;
  detailEl: HTMLElement | null;
  viewerEl: HTMLElement | null;
  btnMobileList: HTMLElement | null;
  btnPanelClose: HTMLElement | null;
  panelGrabber: HTMLElement | null;
  detailGrabber: HTMLElement | null;
  detailClose: HTMLElement | null;
  sheetExpandHint: HTMLElement | null;
  onFlyToSpace: () => void;
  onTogglePanel?: () => void;
  onCollapsePanel?: () => void;
}

export function setupMobileInteractions(config: MobileInteractionsConfig): () => void {
  const {
    panelEl,
    detailEl,
    viewerEl,
    btnMobileList,
    btnPanelClose,
    panelGrabber,
    detailGrabber,
    detailClose,
    sheetExpandHint,
    onFlyToSpace,
    onTogglePanel,
    onCollapsePanel,
  } = config;

  const collapsePanelSafe = () => {
    if (onCollapsePanel) {
      onCollapsePanel();
    } else if (panelEl) {
      panelEl.classList.remove("mobile-open");
      panelEl.classList.add("mobile-hidden");
      panelEl.classList.add("collapsed");
    }
  };

  const isMobileViewport = () =>
    typeof window !== "undefined" && typeof window.innerWidth === "number" ? window.innerWidth <= 768 : true;

  const isPanelVisibleOnMobile = () => {
    if (!panelEl) return false;
    if (panelEl.classList.contains("mobile-hidden") || panelEl.classList.contains("collapsed")) {
      return false;
    }
    const hasSelected = typeof document !== "undefined" && document.body?.classList?.contains("has-selected");
    if (hasSelected) {
      return panelEl.classList.contains("mobile-open");
    }
    return true;
  };

  // =========================================================================
  // 1. Detail drawer (#detail) expand/collapse and anti-accidental-collapse gestures
  // =========================================================================
  const toggleDetailExpansion = () => {
    if (!detailEl) return;
    if (detailEl.classList.contains("mobile-expanded")) {
      detailEl.classList.remove("mobile-expanded");
      detailEl.classList.add("mobile-peek");
    } else {
      detailEl.classList.remove("mobile-peek");
      detailEl.classList.add("mobile-expanded");
    }
  };

  detailGrabber?.addEventListener("click", toggleDetailExpansion);
  sheetExpandHint?.addEventListener("click", toggleDetailExpansion);

  const handleDetailClose = (e: MouseEvent) => {
    e.stopPropagation();
    if (detailEl?.classList.contains("mobile-expanded")) {
      detailEl.classList.remove("mobile-expanded");
      detailEl.classList.add("mobile-peek");
    } else {
      onFlyToSpace();
    }
  };
  detailClose?.addEventListener("click", handleDetailClose);

  let detailStartY = 0;
  let detailStartX = 0;
  let detailStartScrollTop = 0;
  let detailStartedOnHandle = false;

  const handleDetailTouchStart = (e: TouchEvent) => {
    if (e.touches.length > 0) {
      detailStartY = e.touches[0].clientY;
      detailStartX = e.touches[0].clientX;
      detailStartScrollTop = detailEl?.scrollTop ?? 0;
      const target = e.target as HTMLElement | null;
      detailStartedOnHandle = Boolean(
        target?.closest?.("#detail-grabber, .detail-header, #sheet-expand-hint"),
      );
    }
  };

  const handleDetailTouchEnd = (e: TouchEvent) => {
    if (e.changedTouches.length > 0) {
      const deltaY = e.changedTouches[0].clientY - detailStartY;
      const deltaX = Math.abs(e.changedTouches[0].clientX - detailStartX);
      if (Math.abs(deltaY) > 35 && Math.abs(deltaY) > deltaX) {
        if (deltaY < 0) {
          detailEl?.classList.remove("mobile-peek");
          detailEl?.classList.add("mobile-expanded");
        } else {
          // Only collapse if the swipe started on the top handle/header or while scrolled to the top, preventing accidental collapse when scrolling back up
          if (detailStartedOnHandle || detailStartScrollTop <= 4) {
            detailEl?.classList.remove("mobile-expanded");
            detailEl?.classList.add("mobile-peek");
          }
        }
      }
    }
  };

  detailEl?.addEventListener("touchstart", handleDetailTouchStart, { passive: true });
  detailEl?.addEventListener("touchend", handleDetailTouchEnd, { passive: true });

  // =========================================================================
  // 2. Landmark list drawer (#panel) toggle button + drag-down-to-dismiss gesture
  // =========================================================================
  const handleOpenList = (e: MouseEvent) => {
    e.stopPropagation();
    if (onTogglePanel) {
      onTogglePanel();
      return;
    }
    panelEl?.classList.toggle("mobile-open");
    panelEl?.classList.remove("mobile-hidden");
  };
  btnMobileList?.addEventListener("click", handleOpenList);

  const handleClosePanel = (e: MouseEvent) => {
    e.stopPropagation();
    collapsePanelSafe();
  };
  btnPanelClose?.addEventListener("click", handleClosePanel);

  const handleTogglePanel = () => {
    if (onTogglePanel) {
      onTogglePanel();
      return;
    }
    panelEl?.classList.toggle("mobile-open");
  };
  panelGrabber?.addEventListener("click", handleTogglePanel);

  let panelStartY = 0;
  let panelStartX = 0;
  let panelStartTime = 0;
  let panelCanDragDismiss = false;
  let panelDragging = false;
  let panelLastDeltaY = 0;

  const getWonderListScrollTop = () => {
    const listEl = panelEl?.querySelector?.("#wonder-list") as HTMLElement | null | undefined;
    return listEl?.scrollTop ?? panelEl?.scrollTop ?? 0;
  };

  const resetPanelDragVisual = () => {
    if (!panelEl) return;
    panelEl.classList.remove("dragging");
    if (panelEl.style) {
      panelEl.style.transform = "";
    }
  };

  const handlePanelTouchStart = (e: TouchEvent) => {
    if (!isMobileViewport() || !isPanelVisibleOnMobile()) {
      panelCanDragDismiss = false;
      return;
    }
    if (e.touches.length === 0) return;
    panelStartY = e.touches[0].clientY;
    panelStartX = e.touches[0].clientX;
    panelStartTime = Date.now();
    panelDragging = false;
    panelLastDeltaY = 0;

    const target = e.target as HTMLElement | null;
    const startedOnHeaderOrHandle = Boolean(
      target?.closest?.("#panel-grabber, .panel-header, .actions, .hint"),
    );
    const listAtTop = getWonderListScrollTop() <= 2;
    panelCanDragDismiss = startedOnHeaderOrHandle || listAtTop;
  };

  const handlePanelTouchMove = (e: TouchEvent) => {
    if (!panelCanDragDismiss || !panelEl || e.touches.length === 0) return;
    const deltaY = e.touches[0].clientY - panelStartY;
    const deltaX = Math.abs(e.touches[0].clientX - panelStartX);

    if (!panelDragging) {
      // Yield to normal list scrolling on horizontal or upward swipes
      if (deltaY <= 8 || deltaX > deltaY) {
        if (deltaY < -6 || deltaX > 12) {
          panelCanDragDismiss = false;
        }
        return;
      }
      panelDragging = true;
      panelEl.classList.add("dragging");
    }

    if (panelDragging && deltaY > 0) {
      panelLastDeltaY = deltaY;
      if (e.cancelable) {
        e.preventDefault();
      }
      if (panelEl.style) {
        panelEl.style.transform = `translateY(${Math.round(deltaY)}px)`;
      }
    }
  };

  const handlePanelTouchEnd = (e: TouchEvent) => {
    if (!panelCanDragDismiss) return;
    const endY = e.changedTouches.length > 0 ? e.changedTouches[0].clientY : panelStartY + panelLastDeltaY;
    const deltaY = Math.max(endY - panelStartY, panelLastDeltaY);
    const deltaX =
      e.changedTouches.length > 0 ? Math.abs(e.changedTouches[0].clientX - panelStartX) : 0;
    const elapsed = Date.now() - panelStartTime;

    const shouldDismiss =
      (deltaY > 45 && deltaY > deltaX) || (deltaY > 28 && deltaY > deltaX && elapsed < 260);

    resetPanelDragVisual();
    panelCanDragDismiss = false;
    panelDragging = false;
    panelLastDeltaY = 0;

    if (shouldDismiss) {
      collapsePanelSafe();
    }
  };

  const handlePanelTouchCancel = () => {
    resetPanelDragVisual();
    panelCanDragDismiss = false;
    panelDragging = false;
    panelLastDeltaY = 0;
  };

  panelEl?.addEventListener("touchstart", handlePanelTouchStart, { passive: true });
  panelEl?.addEventListener("touchmove", handlePanelTouchMove, { passive: false });
  panelEl?.addEventListener("touchend", handlePanelTouchEnd, { passive: true });
  panelEl?.addEventListener("touchcancel", handlePanelTouchCancel, { passive: true });

  // =========================================================================
  // 3. Tap empty 3D canvas space to auto-collapse drawers (works from initial expanded state too; ignores drag-orbit)
  // =========================================================================
  let viewerDownX = 0;
  let viewerDownY = 0;
  let viewerMoved = false;

  const handleViewerPointerDown = (e: PointerEvent) => {
    viewerDownX = e.clientX;
    viewerDownY = e.clientY;
    viewerMoved = false;
  };

  const handleViewerPointerMove = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - viewerDownX, e.clientY - viewerDownY) > 10) {
      viewerMoved = true;
    }
  };

  const handleViewerClick = () => {
    if (viewerMoved) {
      viewerMoved = false;
      return;
    }
    if (isMobileViewport()) {
      if (detailEl?.classList.contains("mobile-expanded")) {
        detailEl.classList.remove("mobile-expanded");
        detailEl.classList.add("mobile-peek");
      }
      if (isPanelVisibleOnMobile()) {
        collapsePanelSafe();
      }
    }
  };

  viewerEl?.addEventListener("pointerdown", handleViewerPointerDown);
  viewerEl?.addEventListener("pointermove", handleViewerPointerMove);
  viewerEl?.addEventListener("click", handleViewerClick);

  return () => {
    detailGrabber?.removeEventListener("click", toggleDetailExpansion);
    sheetExpandHint?.removeEventListener("click", toggleDetailExpansion);
    detailClose?.removeEventListener("click", handleDetailClose);
    detailEl?.removeEventListener("touchstart", handleDetailTouchStart);
    detailEl?.removeEventListener("touchend", handleDetailTouchEnd);
    btnMobileList?.removeEventListener("click", handleOpenList);
    btnPanelClose?.removeEventListener("click", handleClosePanel);
    panelGrabber?.removeEventListener("click", handleTogglePanel);
    panelEl?.removeEventListener("touchstart", handlePanelTouchStart);
    panelEl?.removeEventListener("touchmove", handlePanelTouchMove);
    panelEl?.removeEventListener("touchend", handlePanelTouchEnd);
    panelEl?.removeEventListener("touchcancel", handlePanelTouchCancel);
    viewerEl?.removeEventListener("pointerdown", handleViewerPointerDown);
    viewerEl?.removeEventListener("pointermove", handleViewerPointerMove);
    viewerEl?.removeEventListener("click", handleViewerClick);
  };
}
