import type tellux from "tellux";
import type { FlightController } from "./flight";
import { waitForMapTiles } from "./tileOptimization";
import { WONDERS, type Wonder } from "./wonders";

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
      this.btnTour.textContent = "巡礼中…";
    }
    this.onStatusChange("开始环球巡礼");

    const tourList = category === "all" ? WONDERS : WONDERS.filter((w) => w.category === category);
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    const tileMaxWaitMs = isMobile ? 6_000 : 9_000;

    try {
      for (const wonder of tourList) {
        if (!isActive()) break;
        try {
          this.onWonderStep(wonder);
          this.onStatusChange(`巡礼 ${wonder.index}/${WONDERS.length} · ${wonder.nameZh}`);

          await this.flight.flyToWonder(wonder, true);
          if (!isActive()) break;

          this.onStatusChange(`等待地图加载 · ${wonder.nameZh}`);
          await waitForMapTiles(this.viewer, isActive, tileMaxWaitMs, 800);
          if (!isActive()) break;

          this.onStatusChange(`巡礼 ${wonder.index}/${WONDERS.length} · ${wonder.nameZh}`);
          await interruptibleSleep(isMobile ? 4500 : 6000, isActive);
        } catch (err) {
          console.warn(`Tour step failed at ${wonder.id}, advancing to next wonder:`, err);
        }
      }
    } finally {
      if (generation === this.tourGeneration) {
        this.stopTour();
        this.onStatusChange("巡礼结束 · 可继续点选遗址");
      }
    }
  }

  public stopTour(): void {
    if (this._isTouring) {
      this._isTouring = false;
      this.tourGeneration += 1;
      if (this.btnTour) {
        this.btnTour.classList.remove("active");
        this.btnTour.textContent = "环球巡礼";
      }
      this.onTourEnded();
    }
  }
}
