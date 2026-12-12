import { describe, expect, it } from "vitest";
import mainSource from "./main.tsx?raw";
import mapPageSource from "./pages/MapPage.tsx?raw";
import indexHtml from "../index.html?raw";

describe("leaflet stylesheet availability independent of the /map route", () => {
  it("imports leaflet.css from the eagerly-loaded entry module", () => {
    expect(mainSource).toContain('import "leaflet/dist/leaflet.css";');
  });

  it("is no longer owned by the lazy MapPage chunk", () => {
    expect(mapPageSource).not.toContain("leaflet/dist/leaflet.css");
  });

  it("wires the entry module from index.html", () => {
    expect(indexHtml).toContain('src="/src/main.tsx"');
  });
});
