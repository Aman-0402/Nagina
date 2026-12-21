import { useEffect, useState } from "react";
import { PLACE } from "./site";

const KEY = "nagina-intro";

/** Once per visit, and not with reduced motion. `?intro` forces it. */
function wanted() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return new URLSearchParams(location.search).has("intro") || !sessionStorage.getItem(KEY);
  } catch {
    return false;
  }
}

/** A stone is cut facet by facet, then the velvet box opens onto the shop. */
export default function Intro() {
  const [open, setOpen] = useState(wanted);

  const close = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode: the intro will just show again */
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("intro");
    const timer = setTimeout(close, 2900);
    return () => {
      clearTimeout(timer);
      document.documentElement.classList.remove("intro");
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="intro-screen" role="status" aria-label={`Loading ${PLACE.name}`}>
      <div className="lid top-lid" />
      <div className="lid bottom-lid" />
      <div className="intro-stone">
        <svg viewBox="0 0 200 180" aria-hidden>
          <path className="i-fill" d="M50 30h100l40 42-90 96-90-96z" />
          <path pathLength="1" d="M50 30h100l40 42-90 96-90-96z" />
          <path pathLength="1" style={{ animationDelay: "0.45s" }} d="M10 72h180M50 30l-6 42 56 96 56-96-6-42" />
          <path pathLength="1" style={{ animationDelay: "0.85s" }} d="M44 72l28-42 28 42 28-42 28 42M72 72l28 96 28-96" />
          <path className="i-glint" d="M150 10q4 24 26 28-22 4-26 28-4-24-26-28 22-4 26-28z" />
        </svg>
        <p>{PLACE.name}</p>
      </div>
      <button type="button" onClick={close}>Skip</button>
    </div>
  );
}
