import type * as THREE from "three";
import type { Wonder } from "../wonders";

/**
 * Centralized core state for EarthWonders browsing, flights, and cutaway views,
 * preventing conflicting boolean flags scattered across the main module.
 */
export class ExplorationState {
  public selectedId: string | null = null;
  public currentWonder: Wonder | null = null;
  public hasArrivedCurrentWonder = false;
  public activePivotPos: THREE.Vector3 | null = null;
  public activeCategory = "all";
  public wireframeOn = false;
  public landmarkNightOn = false;
  public zenModeActive = false;

  /**
   * Reset arrival state and rotation pivot when flying to a new landmark.
   */
  public beginVisit(wonder: Wonder): void {
    this.selectedId = wonder.id;
    this.currentWonder = wonder;
    this.hasArrivedCurrentWonder = false;
    this.activePivotPos = null;
    this.wireframeOn = false;
  }

  /**
   * Sync state for a single tour step transition.
   */
  public syncTourStep(wonder: Wonder): void {
    this.beginVisit(wonder);
  }

  /**
   * Mark the current target landmark as arrived and lock the rotation center.
   */
  public markArrived(wonderId: string, pivot: THREE.Vector3): boolean {
    if (this.selectedId !== wonderId) return false;
    this.hasArrivedCurrentWonder = true;
    this.activePivotPos = pivot;
    return true;
  }

  /**
   * Return to outer space view and clear all local landmark focus state.
   */
  public resetToSpace(): void {
    this.selectedId = null;
    this.currentWonder = null;
    this.hasArrivedCurrentWonder = false;
    this.activePivotPos = null;
    this.wireframeOn = false;
    this.landmarkNightOn = false;
  }
}
