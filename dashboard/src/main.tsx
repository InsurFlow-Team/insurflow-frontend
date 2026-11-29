import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
// Leaflet's stylesheet must ship with the ENTRY chunk: the registration and
// accident-intake maps (LocationMapPicker) render before /map is ever visited,
// and MapPage is lazy-loaded — importing leaflet.css there left those maps
// unstyled (blank/strip tiles) until the dispatch route was opened.
import "leaflet/dist/leaflet.css";
import App from "./App.tsx";
import { AuthProvider } from "./contexts/AuthContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);