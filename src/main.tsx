import "@fontsource/marcellus";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/700.css";
import { createRoot } from "react-dom/client";
import App from "./App";
import Intro from "./Intro";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <Intro />
  </>,
);
