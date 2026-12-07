import type { Wonder } from "../wonders";
import { WONDERS } from "../wonders";
import { getReferencePhoto, resolvePhotoUrl } from "../data/referencePhotos";
import { formatPhotoCredit, getLocalizedWonder, t } from "../i18n";

export interface DetailPanelElements {
  detailEl: HTMLElement | null;
  detailKicker: HTMLElement | null;
  detailTitle: HTMLElement | null;
  detailEn: HTMLElement | null;
  detailBlurb: HTMLElement | null;
  specsEl: HTMLElement | null;
  inspectBar: HTMLElement | null;
  comparisonEl: HTMLElement | null;
  comparisonImage: HTMLImageElement | null;
  comparisonSource: HTMLAnchorElement | null;
  comparisonCredit: HTMLElement | null;
  panelEl: HTMLElement | null;
  btnWireframe: HTMLElement | null;
  btnNightmode: HTMLElement | null;
  btnMinimize?: HTMLElement | null;
  headingRow?: HTMLElement | null;
}

export class DetailPanelController {
  private els: DetailPanelElements;
  private isMinimizedState = false;
  private photoLoadToken = 0;

  constructor(elements: DetailPanelElements) {
    this.els = elements;
    this.initMinimizeEvents();
  }

  private initMinimizeEvents(): void {
    const { detailEl, btnMinimize, headingRow } = this.els;
    btnMinimize?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleMinimize();
    });

    // When minimized to a pill, clicking the pill body quickly expands the card
    headingRow?.addEventListener("click", () => {
      if (this.isMinimizedState) {
        this.expand();
      }
    });

    detailEl?.addEventListener("click", () => {
      if (this.isMinimizedState) {
        this.expand();
      }
    });
  }

  public get isMinimized(): boolean {
    return this.isMinimizedState;
  }

  public toggleMinimize(): void {
    if (this.isMinimizedState) {
      this.expand();
    } else {
      this.minimize();
    }
  }

  public minimize(): void {
    const { detailEl, btnMinimize } = this.els;
    this.isMinimizedState = true;
    detailEl?.classList.add("minimized");
    if (btnMinimize) {
      btnMinimize.textContent = "▼";
      btnMinimize.title = t("detail.expandTitle");
      btnMinimize.setAttribute("aria-label", t("detail.expand"));
    }
  }

  public expand(): void {
    const { detailEl, btnMinimize } = this.els;
    this.isMinimizedState = false;
    detailEl?.classList.remove("minimized");
    if (btnMinimize) {
      btnMinimize.textContent = "▲";
      btnMinimize.title = t("detail.collapseTitle");
      btnMinimize.setAttribute("aria-label", t("detail.collapse"));
    }
  }

  public resetInspectionMode(): void {
    const { btnWireframe, btnNightmode } = this.els;
    if (btnWireframe) {
      btnWireframe.classList.remove("active");
      btnWireframe.textContent = t("detail.wireframe");
    }
    if (btnNightmode) {
      btnNightmode.classList.remove("active");
      btnNightmode.textContent = t("detail.nightMode");
    }
  }

  public showDetail(wonder: Wonder, onRenderList?: () => void): void {
    const {
      detailEl,
      detailKicker,
      detailTitle,
      detailEn,
      detailBlurb,
      specsEl,
      inspectBar,
      comparisonEl,
      comparisonImage,
      comparisonSource,
      comparisonCredit,
      panelEl,
    } = this.els;

    onRenderList?.();
    this.expand();

    const loc = getLocalizedWonder(wonder);
    if (detailKicker) {
      detailKicker.textContent = `${String(wonder.index).padStart(2, "0")} / ${String(WONDERS.length).padStart(2, "0")} · ${loc.completed}`;
    }
    if (detailTitle) detailTitle.textContent = loc.name;
    if (detailEn) detailEn.textContent = loc.secondaryName ? `${loc.secondaryName} · ${loc.place}` : loc.place;
    if (detailBlurb) detailBlurb.textContent = loc.blurb;

    // Render technical and engineering specifications (Specs)
    if (specsEl) {
      if (loc.specs && Object.keys(loc.specs).length > 0) {
        specsEl.replaceChildren();
        for (const [lbl, val] of Object.entries(loc.specs)) {
          const item = document.createElement("div");
          item.className = "spec-item";
          const lSpan = document.createElement("span");
          lSpan.className = "spec-label";
          lSpan.textContent = lbl;
          const vSpan = document.createElement("span");
          vSpan.className = "spec-val";
          vSpan.textContent = val;
          item.append(lSpan, vSpan);
          specsEl.append(item);
        }
        specsEl.classList.remove("hidden");
      } else {
        specsEl.classList.add("hidden");
      }
    }

    // Deep engineering cutaway section (Pentagon3D mode)
    if (inspectBar) {
      if (wonder.hasInspection) {
        inspectBar.classList.remove("hidden");
      } else {
        inspectBar.classList.add("hidden");
      }
    }
    this.resetInspectionMode();

    // Real-world reference photo rendering and safe loading
    const photo = getReferencePhoto(wonder.id);
    if (comparisonEl && comparisonImage && comparisonSource && comparisonCredit) {
      if (photo) {
        comparisonImage.classList.remove("image-unavailable");
        comparisonImage.alt = t("detail.photoAlt", { name: loc.name });
        comparisonSource.href = photo.page;
        comparisonCredit.textContent = formatPhotoCredit(photo.credit);

        const primaryUrl = resolvePhotoUrl(photo.image);
        const token = ++this.photoLoadToken;
        let triedFallback = false;

        // Immediately hide and clear the previous landmark's photo to prevent mismatched images mid-flight
        comparisonImage.onload = null;
        comparisonImage.onerror = null;
        comparisonImage.classList.add("image-unavailable");
        comparisonImage.removeAttribute("src");

        comparisonImage.onerror = () => {
          if (token !== this.photoLoadToken) return;
          if (!triedFallback && photo.fallbackImage && comparisonImage.src !== photo.fallbackImage) {
            triedFallback = true;
            comparisonImage.src = photo.fallbackImage;
            return;
          }
          comparisonImage.classList.add("image-unavailable");
          comparisonCredit.textContent = t("detail.photoError", { credit: formatPhotoCredit(photo.credit) });
        };

        comparisonImage.onload = () => {
          if (token !== this.photoLoadToken) return;
          comparisonImage.classList.remove("image-unavailable");
        };

        comparisonImage.src = primaryUrl;
        comparisonEl.classList.remove("hidden");
      } else {
        comparisonImage.removeAttribute("src");
        comparisonImage.alt = "";
        comparisonImage.onerror = null;
        comparisonSource.href = "#";
        comparisonCredit.textContent = "";
        comparisonEl.classList.add("hidden");
      }
    }

    document.body.classList.add("has-selected");
    panelEl?.classList.remove("mobile-open");
    panelEl?.classList.add("mobile-hidden");
    if (detailEl) {
      detailEl.classList.remove("hidden");
      detailEl.classList.remove("mobile-expanded");
      detailEl.classList.add("mobile-peek");
    }
  }

  public hideDetail(): void {
    const { detailEl, panelEl } = this.els;
    document.body.classList.remove("has-selected", "panel-collapsed");
    panelEl?.classList.remove("mobile-hidden", "mobile-open", "collapsed");
    if (detailEl) {
      detailEl.classList.add("hidden");
      detailEl.classList.remove("mobile-peek", "mobile-expanded", "minimized");
    }
    this.isMinimizedState = false;
    if (this.els.btnMinimize) {
      this.els.btnMinimize.textContent = "▲";
      this.els.btnMinimize.title = t("detail.collapseTitle");
      this.els.btnMinimize.setAttribute("aria-label", t("detail.collapse"));
    }
    this.resetInspectionMode();
  }
}
