// Runs scene.ts off the main thread: starting the graphics card and building the lighting can
// stall for half a second, and the page must keep answering while it happens.
import { createScene, type Start, type ToScene } from "./scene";

let send: ((message: ToScene) => void) | undefined;

onmessage = ({ data }: MessageEvent<(Start & { type: "start"; canvas: OffscreenCanvas }) | ToScene>) => {
  if (data.type !== "start") return send?.(data);
  try {
    send = createScene(data.canvas, data, (message) => postMessage(message));
  } catch {
    postMessage("failed");
  }
};
