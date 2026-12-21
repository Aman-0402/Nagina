// A jeweller's lighting table made from code (no downloaded images). Metal needs broad soft
// light with dark gaps; stones need many small bright lamps against dark so they flash.
import * as THREE from "three";

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function room(low: string, high: string) {
  const scene = new THREE.Scene();
  const geometry = new THREE.SphereGeometry(20, 32, 16);
  const colours: number[] = [];
  const a = new THREE.Color(low);
  const b = new THREE.Color(high);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const c = a.clone().lerp(b, (position.getY(i) / 20 + 1) / 2);
    colours.push(c.r, c.g, c.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  return scene;
}

function lamp(scene: THREE.Scene, at: [number, number, number], w: number, h: number, power: number, colour = "#ffffff") {
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  panel.position.set(...at);
  panel.lookAt(0, 0, 0);
  scene.add(panel);
}

const dispose = (scene: THREE.Scene) =>
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    mesh.geometry?.dispose();
    (mesh.material as THREE.Material | undefined)?.dispose();
  });

export function studio(renderer: THREE.WebGLRenderer) {
  const soft = room("#3a2326", "#d9cfd2");
  lamp(soft, [-9, 6, 7], 9, 9, 3.2);
  lamp(soft, [10, 3, 4], 4, 12, 2.4, "#ffe9cf");
  lamp(soft, [0, 11, -2], 10, 6, 2.2);
  lamp(soft, [3, -2, -11], 14, 3, 1.6, "#ffd9e4");
  lamp(soft, [-6, -1, 10], 2.5, 12, 0.03);
  lamp(soft, [7, -3, 8], 2, 10, 0.04);
  lamp(soft, [-2, 2, 11], 0.7, 12, 4);
  lamp(soft, [-11, -2, -3], 3, 10, 0.03);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const metal = pmrem.fromScene(soft, 0.02);
  pmrem.dispose();

  const sharp = room("#140a18", "#6c6470");
  const next = random(11);
  for (let i = 0; i < 90; i++) {
    const y = next() * 1.7 - 0.7;
    const around = next() * Math.PI * 2;
    const flat = Math.sqrt(Math.max(0, 1 - y * y));
    const tint = i % 9 === 0 ? "#bcd4ff" : i % 7 === 0 ? "#ffd9a8" : "#ffffff";
    lamp(sharp, [Math.cos(around) * flat * 12, y * 12, Math.sin(around) * flat * 12], 0.6 + next() * 2.2, 0.6 + next() * 2.2, 1.6 + next() * 5, tint);
  }
  lamp(sharp, [-7, 8, 6], 6, 6, 3);
  const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const camera = new THREE.CubeCamera(0.1, 100, target);
  camera.update(renderer, sharp);

  dispose(soft);
  dispose(sharp);
  return {
    metal: metal.texture,
    stones: target.texture,
    dispose() {
      metal.dispose();
      target.dispose();
    },
  };
}
