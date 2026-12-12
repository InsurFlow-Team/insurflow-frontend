// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import I18nProvider from "../../i18n/I18nProvider";
import ClaimWorkspaceTabs, { type WorkspaceTab } from "./ClaimWorkspaceTabs";

function Tabs() {
  const [active, setActive] = useState<WorkspaceTab>("overview");
  return <ClaimWorkspaceTabs active={active} onChange={setActive} />;
}

afterEach(() => { cleanup(); window.localStorage.clear(); document.documentElement.dir = "ltr"; });

it.each([
  { locale: "en", first: "Overview", second: "Inspection & Evidence", arrow: "{ArrowRight}" },
  { locale: "ar", first: "نظرة عامة", second: "المعاينة والأدلة", arrow: "{ArrowLeft}" },
])("supports manual keyboard activation in $locale", async ({ locale, first, second, arrow }) => {
  window.localStorage.setItem("sawn.locale", locale);
  const user = userEvent.setup();
  render(<I18nProvider><Tabs /></I18nProvider>);
  const overview = screen.getByRole("tab", { name: first });
  const inspection = screen.getByRole("tab", { name: second });
  expect(overview.getAttribute("aria-selected")).toBe("true");
  expect(overview.getAttribute("aria-controls")).toBe("claim-panel-overview");
  overview.focus();
  await user.keyboard(arrow);
  expect(document.activeElement).toBe(inspection);
  expect(overview.getAttribute("aria-selected")).toBe("true");
  await user.keyboard("{Enter}");
  expect(inspection.getAttribute("aria-selected")).toBe("true");
  await user.keyboard("{End}");
  expect(document.activeElement?.id).toBe("claim-tab-activity");
  await user.keyboard(" ");
  expect(document.activeElement?.getAttribute("aria-selected")).toBe("true");
  await user.keyboard("{Home}");
  expect(document.activeElement).toBe(overview);
});
