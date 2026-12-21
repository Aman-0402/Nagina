// Draws one piece: builds it up on first show, turns with a drag, and lets it glint.
// Frames are drawn only while it is on screen.
import * as THREE from "three";
import type { Kind, Ring } from "../site";
import { buildPiece, buildRing, disposeJewel, makeKit } from "./build";
import { studio } from "./studio";

export type Spec = Ring | { piece: string; kind: Kind };
export type View = { show: (spec: Spec) => void; dispose: () => void };

const clamp = THREE.MathUtils.clamp;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** Which way each sort of piece is looked at: turn, then height of the eye (radians). */
const ANGLES: Record<Kind | "design", [number, number]> = {
  design: [-0.5, 0.58],
  rings: [-0.5, 0.58],
  earrings: [0, 0.06],
  necklaces: [0, 0.04],
  bangles: [0.2, 0.62],
};

/** Only what changes the look; ring size and engraving do not. */
const keyOf = (s: Spec) => ("piece" in s ? s.piece : [s.style, s.shape, s.stone, s.carat, s.metal].join());

function starTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.12, "rgba(255,246,225,0.55)");
  glow.addColorStop(0.4, "rgba(255,230,190,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(255,255,255,0.85)";
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(64, 4);
  g.lineTo(64, 124);
  g.moveTo(4, 64);
  g.lineTo(124, 64);
  g.stroke();
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function startView(
  host: HTMLElement,
  spec: Spec,
  { sway = false, assemble = false, glint = true, onReady = () => {}, onLost = () => {} } = {},
): View {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const light = studio(renderer);
  scene.environment = light.metal;
  const kit = makeKit(light.stones, matchMedia("(min-width: 760px)").matches ? 5 : 4);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const turntable = new THREE.Group();
  scene.add(turntable);

  const star = starTexture();
  const stars = Array.from({ length: 6 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: star, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
    s.visible = false;
    scene.add(s);
    return s;
  });

  let current = spec;
  let jewel: THREE.Group | null = null;
  let builtAt = performance.now();
  let dropping = assemble && !still;
  let distance = 0;
  let goal = 10;
  let size = 1;
  const centre = new THREE.Vector3();
  let spin = 0;
  let turn = 0;
  const angles = () => ANGLES["piece" in current ? current.kind : "design"];

  function frame() {
    if (!jewel) return;
    turntable.rotation.y = 0;
    turntable.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(jewel);
    const span = box.getSize(new THREE.Vector3());
    box.getCenter(centre);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const tilt = angles()[1];
    const high = span.y * Math.cos(tilt) + span.z * Math.sin(tilt);
    const wide = Math.max(span.x, span.z * 0.85);
    size = Math.max(span.x, span.y);
    goal = (Math.max(high / 2 / half, wide / 2 / (half * camera.aspect)) + span.z / 2) * 1.14;
    if (!distance || still) distance = goal;
  }

  function rebuild() {
    if (jewel) {
      turntable.remove(jewel);
      disposeJewel(jewel, kit);
    }
    jewel = "piece" in current ? buildPiece(kit, current.piece) : buildRing(kit, current);
    turntable.add(jewel);
    frame();
  }

  /** Parts grow in and stones drop into place. Returns true while that runs. */
  function animate(t: number) {
    const since = (t - builtAt) / 1000;
    let busy = false;
    jewel?.traverse((o) => {
      const b = o.userData.build as { delay: number; rise: number; y: number; s: THREE.Vector3 } | undefined;
      if (!b) return;
      const k = dropping ? clamp((since - b.delay) / 0.7, 0, 1) : 1;
      if (k < 1) busy = true;
      o.visible = k > 0;
      o.position.y = b.y + (1 - easeOut(k)) * b.rise;
      o.scale.copy(b.s).multiplyScalar(b.rise ? 1 : 0.5 + 0.5 * easeOut(k));
    });
    if (dropping && !busy) dropping = false;
    return busy;
  }

  let raf = 0;
  let onScreen = true;
  let ready = false;
  let lastDraw = 0;
  let last = 0;
  let down: { x: number; turn: number; t: number } | null = null;

  const wake = () => {
    if (!raf && onScreen && ready) raf = requestAnimationFrame(tick);
  };

  function tick(t: number) {
    raf = 0;
    const step = clamp((t - (last || t)) / 16.7, 0.2, 3);
    last = t;
    let moving = animate(t);
    if (!down && Math.abs(spin) > 0.0005) {
      turn += spin * step;
      spin *= 0.93 ** step;
      moving = true;
    }
    if (Math.abs(goal - distance) > 0.003) {
      distance += (goal - distance) * (1 - 0.86 ** step);
      moving = true;
    }
    const swaying = sway && !still && !down;
    const [face, tilt] = angles();
    const yaw = face + turn + (swaying ? Math.sin(t / 2400) * 0.42 : 0);

    // Idle movement is drawn at half rate, to spare the battery.
    if (moving || down || t - lastDraw > 32) {
      turntable.rotation.y = yaw;
      camera.position.set(centre.x, centre.y + Math.sin(tilt) * distance, Math.cos(tilt) * distance);
      camera.lookAt(centre.x, centre.y, 0);
      const spots = (jewel?.userData.glints ?? []) as THREE.Vector3[];
      stars.forEach((s, i) => {
        const at = spots[i];
        const flash = at && glint && !dropping ? Math.max(0, Math.sin(yaw * 9 + i * 2.3 + (still ? 0 : t / 620))) ** 24 : 0;
        s.visible = flash > 0.02;
        if (!s.visible) return;
        s.position.copy(at).applyAxisAngle(turntable.up, yaw);
        s.scale.setScalar(size * 0.2 * flash);
        (s.material as THREE.SpriteMaterial).opacity = flash;
      });
      renderer.render(scene, camera);
      lastDraw = t;
    }
    if (moving || down || swaying) wake();
    else last = 0;
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distance = 0;
    frame();
    lastDraw = 0;
    wake();
  });
  resize.observe(host);
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) wake();
  });
  seen.observe(host);

  const el = renderer.domElement;
  const press = (e: PointerEvent) => {
    down = { x: e.clientX, turn, t: turn };
    spin = 0;
    el.setPointerCapture(e.pointerId);
    wake();
  };
  const move = (e: PointerEvent) => {
    if (!down) return;
    const next = down.turn + (e.clientX - down.x) * 0.012;
    spin = next - down.t;
    down.t = next;
    turn = next;
  };
  const release = () => {
    down = null;
    if (still) spin = 0;
    lastDraw = 0;
    wake();
  };
  el.addEventListener("pointerdown", press);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("webglcontextlost", onLost);

  let gone = false;
  (async () => {
    rebuild();
    await renderer.compileAsync(scene, camera);
    // Do not build the ring up where nobody can see it: wait for the welcome screen to leave.
    while (assemble && !gone && document.documentElement.classList.contains("intro")) await new Promise((r) => setTimeout(r, 100));
    if (gone) return;
    ready = true;
    builtAt = performance.now();
    wake();
    requestAnimationFrame(() => requestAnimationFrame(() => !gone && onReady()));
  })().catch(onLost);

  return {
    show(next) {
      if (keyOf(next) === keyOf(current)) return;
      current = next;
      if (!ready) return;
      dropping = false;
      rebuild();
      lastDraw = 0;
      wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      el.removeEventListener("webglcontextlost", onLost);
      if (jewel) disposeJewel(jewel, kit);
      for (const s of stars) s.material.dispose();
      star.dispose();
      kit.dispose();
      light.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
