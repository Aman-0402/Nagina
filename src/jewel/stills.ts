// Dev only. Draws one piece in a square box so it can be saved as a picture for
// public/pieces/ (screenshot #still with a transparent background, then save as WebP).
import { PIECES, PRESETS, type StyleId } from "../site";
import { startView, type Spec } from "./view";

export function mountStill(id: string, size = 900) {
  const box = document.createElement("div");
  box.id = "still";
  box.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;z-index:999`;
  document.body.replaceChildren(box);
  document.documentElement.style.background = document.body.style.background = "transparent";
  const piece = PIECES.find((p) => p.id === id);
  const spec: Spec = piece ? { piece: piece.id, kind: piece.kind } : PRESETS[id.replace("ring-", "") as StyleId];
  return new Promise<void>((resolve) => startView(box, spec, { glint: false, onReady: resolve }));
}
