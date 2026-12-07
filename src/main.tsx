import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/source-serif-4/index.css";
import "@fontsource/caveat/500.css";
import "@fontsource/caveat/700.css";
import "./styles.css";
import "./handmade.css";
import { HAND } from "./design";

document.documentElement.dataset.hand = HAND;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
