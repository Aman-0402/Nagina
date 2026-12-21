import { useEffect, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";
import type { Spec, View } from "./jewel/view";
import { picture } from "./shared";

const can3D = () => typeof WebGL2RenderingContext !== "undefined";
const wide = () => matchMedia("(min-width: 760px)").matches;

type Props = { spec: Spec; still: string; alt: string; sway?: boolean; assemble?: boolean; auto?: boolean };

/**
 * One piece. Wide screens draw it in 3D. Phones show a picture and load 3D only when the
 * visitor changes something or asks to turn it.
 */
export function JewelStage({ spec, still, alt, sway = false, assemble = false, auto = false }: Props) {
  const [live, setLive] = useState(() => can3D() && (auto || wide()));
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<View | null>(null);
  const latest = useRef(spec);
  latest.current = spec;
  const first = useRef(JSON.stringify(spec));

  useEffect(() => {
    if (JSON.stringify(spec) !== first.current && can3D()) setLive(true);
    view.current?.show(spec);
  }, [spec]);

  useEffect(() => {
    if (!live) return;
    let gone = false;
    import("./jewel/view")
      .then(({ startView }) => {
        if (gone || !host.current) return;
        view.current = startView(host.current, latest.current, {
          sway,
          assemble: assemble && wide(),
          onReady: () => setReady(true),
          onLost: () => setLive(false),
        });
      })
      .catch(() => setLive(false));
    return () => {
      gone = true;
      view.current?.dispose();
      view.current = null;
      setReady(false);
    };
  }, [live, sway, assemble]);

  // A screen that builds the ring up should not show the finished picture first.
  const showPicture = !ready && !(live && assemble && wide());
  return (
    <div className="stage">
      {showPicture && <img src={picture(still)} alt={alt} width={800} height={800} fetchPriority="high" />}
      <div ref={host} className="stage-canvas" data-ready={ready || undefined} role={ready ? "img" : undefined} aria-label={ready ? `${alt}. Drag to turn.` : undefined} />
      {!live && can3D() && (
        <button type="button" className="stage-open" onClick={() => setLive(true)}><Rotate3d size={16} aria-hidden />Turn it in 3D</button>
      )}
      {ready && <p className="stage-hint" aria-hidden><Rotate3d size={14} />Drag to turn</p>}
    </div>
  );
}
