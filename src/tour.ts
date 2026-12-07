import type tellux from "tellux";
import type { FlightController } from "./flight";
import { waitForMapTiles } from "./tileOptimization";
import { WONDERS, type Wonder } from "./wonders";
import { getWonderDisplayName, t } from "./i18n";

export interface TourManagerConfig {
  viewer: InstanceType<typeof tellux.Viewer>;
  flightController: FlightController;
  btnTour: HTMLButtonElement | null;
  onWonderStep: (wonder: Wonder) => void;
  onStatusChange: (text: string) => void;
  onTourEnded: () => void;
  onBeforeTour?: () => void;
}

function interruptibleSleep(ms: number, shouldContinue: () => boolean): Promise<void> {
  return new Promise<void>((resolve) => {
    const startedAt = Date.now();
    const timer = setInterval(() => {
      if (!shouldContinue() || Date.now() - startedAt >= ms) {
        clearInterval(timer);
        resolve();
      }
    }, 150);
  });
}

export class TourManager {
  private viewer: InstanceType<typeof tellux.Viewer>;
  private flight: FlightController;
  private btnTour: HTMLButtonElement | null;
  private onWonderStep: (wonder: Wonder) => void;
  private onStatusChange: (text: string) => void;
  private onTourEnded: () => void;
  private onBeforeTour?: () => void;

  private _isTouring = false;
  private tourGeneration = 0;

  constructor(config: TourManagerConfig) {
    this.viewer = config.viewer;
    this.flight = config.flightController;
    this.btnTour = config.btnTour;
    this.onWonderStep = config.onWonderStep;
    this.onStatusChange = config.onStatusChange;
    this.onTourEnded = config.onTourEnded;
    this.onBeforeTour = config.onBeforeTour;
  }

  public get isTouring(): boolean {
    return this._isTouring;
  }

  public async runTour(category = "all"): Promise<void> {
    if (this.flight.isFlying) return;
    this.stopTour();
    this.onBeforeTour?.();

    this._isTouring = true;
    const generation = ++this.tourGeneration;
    const isActive = () => this._isTouring && generation === this.tourGeneration;

    if (this.btnTour) {
      this.btnTour.classList.add("active");
      this.btnTour.textContent = t("action.touring");
    }
    this.onStatusChange(t("status.tourStart"));

    const tourList = category === "all" ? WONDERS : WONDERS.filter((w) => w.category === category);
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    const tileMaxWaitMs = isMobile ? 6_000 : 9_000;

    try {
      for (const wonder of tourList) {
        if (!isActive()) break;
        try {
          this.onWonderStep(wonder);
          this.onStatusChange(t("status.tourStep", { index: wonder.index, total: WONDERS.length, name: getWonderDisplayName(wonder) }));

          await this.flight.flyToWonder(wonder, true);
          if (!isActive()) break;

          this.onStatusChange(t("status.tourWaiting", { name: getWonderDisplayName(wonder) }));
          await waitForMapTiles(this.viewer, isActive, tileMaxWaitMs, 800);
          if (!isActive()) break;

          this.onStatusChange(t("status.tourStep", { index: wonder.index, total: WONDERS.length, name: getWonderDisplayName(wonder) }));
          await interruptibleSleep(isMobile ? 4500 : 6000, isActive);
        } catch (err) {
          console.warn(`Tour step failed at ${wonder.id}, advancing to next wonder:`, err);
        }
      }
    } finally {
      if (generation === this.tourGeneration) {
        this.stopTour();
        this.onStatusChange(t("status.tourEnd"));
      }
    }
  }

  public stopTour(): void {
    if (this._isTouring) {
      this._isTouring = false;
      this.tourGeneration += 1;
      if (this.btnTour) {
        this.btnTour.classList.remove("active");
        this.btnTour.textContent = t("action.tour");
      }
      this.onTourEnded();
    }
  }
}
