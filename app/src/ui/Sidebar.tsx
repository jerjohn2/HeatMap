import { Logo, Mark } from "./icons";
import { IconPlus } from "./icons";
import { STATUS_LABEL, STATUS_ORDER, summarize } from "../logic";
import type { Account, Filter, Status } from "../types";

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
  activeId,
  onRename,
  onSelect,
  onAdd,
  filter,
  onFilter,
}: {
  workspaceName: string;
  accounts: Account[];
  activeId: string;
  onRename: (name: string) => void;
  onSelect: (id: string) => void;
  onAdd: () => void;
  filter: Filter;
  onFilter: (filter: Filter) => void;
}) {
  const active = accounts.find((account) => account.id === activeId) ?? accounts[0];
  const summary = summarize(active?.rows ?? []);
  const denom = Math.max(1, summary.total - summary.declined);
  const installedPct = (summary.installed / denom) * 100;
  const pursuitPct = (summary.pursuit / denom) * 100;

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
        Accounts
        <button className="icon-btn" type="button" aria-label="Add account" onClick={onAdd}>
          <IconPlus size={15} />
        </button>
      </div>
      <div className="account-list">
        {accounts.map((account) => (
          <button
            key={account.id}
            type="button"
            className={account.id === activeId ? "account is-active" : "account"}
            onClick={() => onSelect(account.id)}
          >
            <Mark hsl={account.brandPrimary} letters={account.shortName} />
            <span className="account-copy">
              <div className="account-short">{account.shortName}</div>
              <div className="account-full">{account.name}</div>
            </span>
          </button>
        ))}
      </div>
      {active && (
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
      )}
    </aside>
  );
}
