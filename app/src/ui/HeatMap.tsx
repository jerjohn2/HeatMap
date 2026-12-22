import { IconPlus } from "./icons";
import { PILLAR_COPY, STATUS_LABEL, groupRows, horizonLabel, summarize } from "../logic";
import type { Tech } from "../types";

export function HeatMap({
  allRows,
  rows,
  activeId,
  onOpen,
  onStatus,
  onAdd,
}: {
  allRows: Tech[];
  rows: Tech[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onStatus: (id: string, anchor: HTMLElement) => void;
  onAdd: (pillar: string) => void;
}) {
  const pillars = groupRows(rows);
  if (!allRows.length) {
    return (
      <div className="empty-state">
        <h3>This account has an empty catalog</h3>
        <p>Add the first technology, or create the account again and copy an existing catalog.</p>
        <button className="primary" type="button" onClick={() => onAdd("")}>
          Add a technology
        </button>
      </div>
    );
  }
  if (!pillars.length) {
    return (
      <div className="empty-state">
        <h3>Nothing matches this view</h3>
        <p>Clear the filter or search to see the full catalog.</p>
      </div>
    );
  }
  return (
    <>
      {rows.length !== allRows.length && (
        <div className="showing">
          Showing {rows.length} of {allRows.length}
        </div>
      )}
      <div className="pillars">
        {pillars.map((pillar) => {
          const full = summarize(allRows.filter((row) => row.pillar === pillar.pillar));
          return (
            <section className="pillar" key={pillar.pillar}>
              <div className="pillar-head">
                <div>
                  <h2>{pillar.pillar}</h2>
                  {PILLAR_COPY[pillar.pillar] && <p className="pillar-blurb">{PILLAR_COPY[pillar.pillar]}</p>}
                </div>
                <div className="pillar-tools">
                  <span className="pillar-count">
                    {full.touched}/{full.total}
                  </span>
                  <button
                    className="icon-btn"
                    type="button"
                    aria-label={`Add technology to ${pillar.pillar}`}
                    onClick={() => onAdd(pillar.pillar)}
                  >
                    <IconPlus size={15} />
                  </button>
                </div>
              </div>
              {pillar.categories.map((category) => (
                <div key={category.category}>
                  <div className="category">{category.category}</div>
                  <div className="tech-list">
                    {category.rows.map((row) => {
                      const extra =
                        row.status === "pursuit"
                          ? horizonLabel(row.horizonDays)
                          : row.status === "blocked" || row.status === "declined"
                            ? row.competitor || null
                            : null;
                      return (
                        <div key={row.id} className={`tech tech-${row.status}${row.id === activeId ? " is-open" : ""}`}>
                          <button type="button" className="tech-main" onClick={() => onOpen(row.id)} title={row.notes || row.technology}>
                            {row.notes ? <i className="note-dot" /> : null}
                            <span className="tech-name">{row.technology}</span>
                          </button>
                          <button
                            type="button"
                            className="badges"
                            aria-label={`Change status for ${row.technology}`}
                            data-popover
                            onClick={(event) => onStatus(row.id, event.currentTarget)}
                          >
                            <span className="badge">{STATUS_LABEL[row.status].badge}</span>
                            {extra ? <span className="meta-chip">{extra}</span> : null}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}
