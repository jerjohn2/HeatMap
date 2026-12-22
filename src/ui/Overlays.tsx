import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { STATUS_LABEL, STATUS_ORDER, parseHorizon } from "../logic";
import type { Status, Tech } from "../types";

export function StatusMenu({
  tech,
  top,
  left,
  onChange,
  onClose,
}: {
  tech: Tech;
  top: number;
  left: number;
  onChange: (partial: Partial<Tech>) => void;
  onClose: () => void;
}) {
  return createPortal(
    <div className="menu" data-popover style={{ top, left }} role="menu" aria-label={`Status for ${tech.technology}`}>
      {STATUS_ORDER.map((status) => (
        <button
          key={status}
          type="button"
          className="status-option"
          role="menuitem"
          onClick={() => {
            onChange({ status });
            if (status !== "pursuit" && status !== "blocked") onClose();
          }}
        >
          <i className={`dot dot-${status}`} />
          {STATUS_LABEL[status].legend}
        </button>
      ))}
      <label>
        <span>Horizon days</span>
        <input
          className="plain-input"
          type="number"
          min={1}
          max={9999}
          value={tech.horizonDays ?? ""}
          onChange={(event) =>
            onChange({
              status: "pursuit" satisfies Status,
              horizonDays: parseHorizon(event.target.value),
            })
          }
        />
      </label>
      <label>
        <span>Competitor</span>
        <input
          className="plain-input"
          value={tech.competitor}
          onChange={(event) => onChange({ status: "blocked", competitor: event.target.value.slice(0, 80) })}
        />
      </label>
    </div>,
    document.body,
  );
}

export function Modal({
  title,
  body,
  children,
  onClose,
}: {
  title: string;
  body?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <h2>{title}</h2>
        {body ? <p>{body}</p> : null}
        {children}
      </div>
    </div>
  );
}
