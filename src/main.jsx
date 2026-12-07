import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";

// Honeybadger (~50 KB) loads after first paint; configure() also installs its global error handlers.
let honeybadger;
function loadHoneybadger() {
  honeybadger ??= import("@honeybadger-io/js").then(({ default: hb }) =>
    hb.configure({
      apiKey: import.meta.env.VITE_HONEYBADGER_API_KEY,
      environment: "production",
    })
  );
  return honeybadger;
}

function report(error, errorInfo) {
  console.error(error);
  loadHoneybadger()
    .then((hb) => hb.notify(error, { context: { componentStack: errorInfo?.componentStack } }))
    .catch((err) => console.error("[honeybadger] failed to report", err));
}

function init() {
  loadHoneybadger().catch((err) => console.error("[honeybadger] failed to load", err));
}

if (document.readyState === "complete") init();
else window.addEventListener("load", init, { once: true });

createRoot(document.getElementById("root"), {
  onCaughtError: report,
  onUncaughtError: report,
}).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
