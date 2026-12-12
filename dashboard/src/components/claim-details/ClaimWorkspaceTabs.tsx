import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "../../i18n/context";

export const WORKSPACE_TABS = ["overview", "inspection", "decision", "activity"] as const;
export type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

const LABELS = {
  overview: "claim.workspace.overview",
  inspection: "claim.workspace.inspection",
  decision: "claim.workspace.decision",
  activity: "claim.workspace.activity",
} as const;

export default function ClaimWorkspaceTabs({ active, onChange }: {
  active: WorkspaceTab;
  onChange: (tab: WorkspaceTab) => void;
}) {
  const { t, dir } = useTranslation();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focused, setFocused] = useState<WorkspaceTab>(active);

  useEffect(() => { setFocused(active); }, [active]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = WORKSPACE_TABS.length - 1;
    else if (event.key === "ArrowRight") next = (index + (dir === "rtl" ? -1 : 1) + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
    else if (event.key === "ArrowLeft") next = (index + (dir === "rtl" ? 1 : -1) + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
    else return;
    event.preventDefault();
    setFocused(WORKSPACE_TABS[next]);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={t("claim.workspace.tabs")} className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5">
      {WORKSPACE_TABS.map((tab, index) => (
        <button key={tab} ref={(node) => { refs.current[index] = node; }} type="button" role="tab"
          id={`claim-tab-${tab}`} aria-controls={`claim-panel-${tab}`} aria-selected={active === tab}
          tabIndex={focused === tab ? 0 : -1} onFocus={() => setFocused(tab)}
          onBlur={(event) => { if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setFocused(active); }}
          onKeyDown={(event) => onKeyDown(event, index)} onClick={() => onChange(tab)}
          className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active === tab ? "bg-primary text-white" : "text-text-muted hover:bg-background hover:text-text"}`}>
          {t(LABELS[tab])}
        </button>
      ))}
    </div>
  );
}
