import type { Scene } from "phaser";
import type { Fight, Unit } from "./combat";
export function loadFighters(scene: Scene): void;
export function prepareFighters(scene: Scene): void;
export function choosePose(unit: Unit, fight?: Fight): [number, number] | null;
export function paintFighter(ctx: CanvasRenderingContext2D, unit: Unit, size: number, fight: Fight | undefined, time: number): boolean;
