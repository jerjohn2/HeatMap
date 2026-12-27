import { useEffect, useState } from "react";
import { IconChevron, IconPlus, Logo, Mark } from "./icons";
import { STATUS_LABEL, STATUS_ORDER, summarize } from "../logic";
import type { Account, Filter, Status, Tech } from "../types";

const LEGEND_FILTER: Record<Status, Filter> = {
  installed: "installed",
  pursuit: "pursuit",
  blocked: "blocked",
  declined: "declined",
  open: "open",
};

export function Sidebar({
  workspaceName,
  accounts,
  rows,
  activeId,
  segments,
  selectedSegments,
  onToggleSegment,
  onClearSegments,
  onRename,
  onSelect,
  onAdd,
  onMove,
  onReorder,
  onSort,
  filter,
  onFilter,
}: {
  workspaceName: string;
  accounts: Account[];
  rows: Tech[];
  activeId: string;
  segments: { segment: string; count: number }[];
  selectedSegments: string[];
  onToggleSegment: (segment: string) => void;
  onClearSegments: () => void;
  onRename: (name: string) => void;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onReorder: (fromId: string, toId: string) => void;
  onSort: (direction: "asc" | "desc") => void;
  filter: Filter;
  onFilter: (filter: Filter) => void;
}) {
  const [sortOpen, setSortOpen] = useState(false);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const summary = summarize(rows);
  const denom = Math.max(1, summary.total - summary.declined);
  const installedPct = (summary.installed / denom) * 100;
  const pursuitPct = (summary.pursuit / denom) * 100;

  useEffect(() => {
    if (!sortOpen) return;
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-account-sort]")) return;
      setSortOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSortOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [sortOpen]);

  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo />
        <div>
          <div className="brand-name">Cloud Control</div>
          <div className="brand-sub">Account heat map</div>
        </div>
      </div>
      <input
        className="workspace-name"
        aria-label="Command center name"
        value={workspaceName}
        onChange={(event) => onRename(event.target.value.slice(0, 80))}
      />
      <div className="kicker">
        Segments
        {selectedSegments.length > 0 ? (
          <button className="text-btn segment-clear" type="button" onClick={onClearSegments}>
            Show all
          </button>
        ) : (
          <span className="segment-all">All</span>
        )}
      </div>
      <div className="segment-list" role="group" aria-label="Filter by segment">
        {segments.map((choice) => {
          const checked = selectedSegments.includes(choice.segment);
          return (
            <label key={choice.segment} className={checked ? "segment-option is-checked" : "segment-option"}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleSegment(choice.segment)}
              />
              <span title={choice.segment}>{choice.segment}</span>
              <span className="legend-count">{choice.count}</span>
            </label>
          );
        })}
      </div>
      <div className="kicker">
        Accounts
        <span className="kicker-actions" data-account-sort>
          <button
            className="text-btn sort-az"
            type="button"
            aria-label="Sort accounts"
            aria-expanded={sortOpen}
            onClick={() => setSortOpen((open) => !open)}
          >
            AZ
          </button>
          <button className="icon-btn" type="button" aria-label="Add account" onClick={onAdd}>
            <IconPlus size={15} />
          </button>
          {sortOpen && (
            <div className="popover account-sort" role="menu">
              <button
                className="menu-item"
                type="button"
                role="menuitem"
                onClick={() => {
                  onSort("asc");
                  setSortOpen(false);
                }}
              >
                Name, A to Z
              </button>
              <button
                className="menu-item"
                type="button"
                role="menuitem"
                onClick={() => {
                  onSort("desc");
                  setSortOpen(false);
                }}
              >
                Name, Z to A
              </button>
            </div>
          )}
        </span>
      </div>
      <div className="account-list">
        {accounts.length === 0 && <p className="segment-empty">No accounts in the selected segments.</p>}
        {accounts.map((account, index) => (
          <div
            key={account.id}
            className={`account-row${account.id === activeId ? " is-active" : ""}${dragOverId === account.id ? " is-drop" : ""}`}
            onDragOver={(event) => {
              if (!event.dataTransfer.types.includes("text/account-id")) return;
              event.preventDefault();
              setDragOverId(account.id);
            }}
            onDragLeave={() => setDragOverId((current) => (current === account.id ? null : current))}
            onDrop={(event) => {
              const fromId = event.dataTransfer.getData("text/account-id");
              if (!fromId) return;
              event.preventDefault();
              setDragOverId(null);
              onReorder(fromId, account.id);
            }}
          >
            <button
              type="button"
              className="account"
              draggable
              aria-label={`${account.name}. Drag to reorder.`}
              onClick={() => onSelect(account.id)}
              onDragStart={(event) => {
                event.dataTransfer.setData("text/account-id", account.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => setDragOverId(null)}
            >
              <Mark hsl={account.brandPrimary} letters={account.shortName} />
              <span className="account-copy">
                <div className="account-short">{account.shortName}</div>
                <div className="account-full">{account.name}</div>
              </span>
            </button>
            <div className="account-moves">
              <button
                className="icon-btn"
                type="button"
                aria-label={`Move ${account.name} up`}
                disabled={index === 0}
                onClick={() => onMove(account.id, -1)}
              >
                <IconChevron direction="up" />
              </button>
              <button
                className="icon-btn"
                type="button"
                aria-label={`Move ${account.name} down`}
                disabled={index === accounts.length - 1}
                onClick={() => onMove(account.id, 1)}
              >
                <IconChevron direction="down" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className="legend-block">
          <div className="kicker" style={{ padding: "4px 6px 6px" }}>
            Legend
          </div>
          {STATUS_ORDER.map((status) => (
            <button
              key={status}
              type="button"
              className={filter === LEGEND_FILTER[status] ? "legend-row is-active" : "legend-row"}
              onClick={() => onFilter(filter === LEGEND_FILTER[status] ? "all" : LEGEND_FILTER[status])}
            >
              <i className={`dot dot-${status}`} />
              <span>{STATUS_LABEL[status].legend}</span>
              <span className="legend-count">{summary[status]}</span>
            </button>
          ))}
          <div className="pipeline">
            <h3>Pipeline coverage</h3>
            <div className="pipeline-pct">{summary.percent}%</div>
            <p>Installed + pursuit (excludes declined)</p>
            <div className="bar" aria-hidden="true">
              <i className="installed" style={{ width: `${installedPct}%` }} />
              <i className="pursuit" style={{ width: `${pursuitPct}%` }} />
            </div>
            <p className="pipeline-counts">
              {summary.installed} installed · {summary.pursuit} in pursuit · {summary.open} open
            </p>
          </div>
        </div>
    </aside>
  );
}
