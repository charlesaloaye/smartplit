import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/global.css";

// Hash routing is only for static hosting without rewrites (e.g. a preview link).
const Router = import.meta.env.VITE_ROUTER === "hash" ? HashRouter : BrowserRouter;

const app = (
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);

const container = document.getElementById("root");
// Public pages arrive pre-rendered for search engines: attach to that HTML.
if (container.hasChildNodes()) hydrateRoot(container, app);
else createRoot(container).render(app);
