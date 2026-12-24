import type { Options } from "./params.ts";

// 提供元の本文や動画の寸法ではなく、プレイヤーを配置する枠の制約。
export const widths = new Map<string, { maxWidth: number; minWidth?: number }>([
  ["x", { maxWidth: 550, minWidth: 300 }],
  ["tiktok", { maxWidth: 360 }],
  ["radiotalk", { maxWidth: 460 }],
  ["bluesky", { maxWidth: 600 }],
  ["geogebra", { maxWidth: 640 }],
  ["note", { maxWidth: 700 }],
  ["bandcamp", { maxWidth: 700 }],
]);

export function applyWidth(element: HTMLElement, provider: string, { maxWidth, align }: Options) {
  const limits = widths.get(provider);
  const cap = Math.min(maxWidth ?? Infinity, limits?.maxWidth ?? Infinity);
  if (Number.isFinite(cap)) {
    element.style.maxWidth = cap + "px";
    element.style.marginLeft = align === "left" ? "0" : "auto";
    element.style.marginRight = align === "right" ? "0" : "auto";
  }
  return limits?.minWidth;
}
