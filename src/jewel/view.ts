// The page's side of the 3D view: owns the canvas, watches its size and the pointer, and hands
// the drawing to a worker. Browsers that cannot draw in a worker draw here instead.
import type { Mood } from "../site";
import type { FromScene, Spec, Start, ToScene } from "./scene";

export type { Spec };
export type View = {
  show: (spec: Spec) => void;
  /** The extra controls: light mood, a push left or right, turning by itself, closer or further, and back to the start. */
  send: (message: Extract<ToScene, { type: "mood" | "nudge" | "auto" | "zoom" | "reset" }>) => void;
  dispose: () => void;
};

export function startView(
  host: HTMLElement,
  spec: Spec,
  { sway = false, glint = true, mood = "shop" as Mood, onReady = () => {}, onLost = () => {} } = {},
): View {
  let canvas: HTMLCanvasElement;
  let send: (message: ToScene) => void = () => {};
  let stop = () => {};
  let current = spec;
  let onScreen = true;
  let down = false;
  let gone = false;

  const options = (): Start => ({
    mood,
    spec: current,
    sway,
    glint,
    still: matchMedia("(prefers-reduced-motion: reduce)").matches,
    wide: matchMedia("(min-width: 760px)").matches,
    ratio: Math.min(devicePixelRatio, 2),
    width: host.clientWidth,
    height: host.clientHeight,
    visible: onScreen,
  });

  const press = (e: PointerEvent) => {
    down = true;
    canvas.setPointerCapture(e.pointerId);
    send({ type: "down", x: e.clientX });
  };
  const move = (e: PointerEvent) => {
    if (down) send({ type: "move", x: e.clientX });
  };
  const release = () => {
    down = false;
    send({ type: "up" });
  };

  /** A fresh canvas: one handed to a worker cannot be taken back. */
  function newCanvas() {
    canvas?.remove();
    canvas = document.createElement("canvas");
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    host.appendChild(canvas);
  }

  const heard = (message: FromScene) => {
    if (gone) return;
    if (message === "ready") onReady();
    else if (message === "lost") onLost();
    else here();
  };

  function here() {
    stop();
    send = stop = () => {};
    newCanvas();
    import("./scene")
      .then(({ createScene }) => {
        if (gone) return;
        const scene = createScene(canvas, options(), heard);
        send = scene;
        stop = () => scene({ type: "dispose" });
      })
      .catch(onLost);
  }

  function inWorker() {
    newCanvas();
    const worker = new Worker(new URL("./scene.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<FromScene>) => heard(e.data);
    worker.onerror = () => heard("failed");
    const screen = canvas.transferControlToOffscreen();
    worker.postMessage({ type: "start", canvas: screen, ...options() }, [screen]);
    send = (message) => worker.postMessage(message);
    stop = () => worker.terminate();
  }

  if (typeof Worker !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype) inWorker();
  else here();

  const resize = new ResizeObserver(() => send({ type: "resize", width: host.clientWidth, height: host.clientHeight }));
  resize.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    send({ type: "visible", on: onScreen });
  });
  seen.observe(host);

  return {
    show(next) {
      current = next;
      send({ type: "show", spec: next });
    },
    send(message) {
      if (message.type === "mood") mood = message.mood;
      send(message);
    },
    dispose() {
      gone = true;
      resize.disconnect();
      seen.disconnect();
      stop();
      canvas.remove();
    },
  };
}
