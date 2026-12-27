import { useMemo, useState } from "react";
import {
  GROUPS,
  LEVELS,
  RELATIONSHIPS,
  groupLabel,
  mailto,
  matchesContactQuery,
  relationshipLabel,
  sortContacts,
} from "../logic";
import type { Contact } from "../types";

type SortKey = "name" | "title" | "group" | "level";

type ListedContact = Contact & { accountId?: string; accountName?: string };

export function ContactSheet({
  contacts,
  query,
  showAccount,
  onOpen,
  onRelationship,
  onAdd,
}: {
  contacts: ListedContact[];
  query: string;
  showAccount: boolean;
  onOpen: (id: string, accountId: string) => void;
  onRelationship: (id: string, accountId: string, status: string) => void;
  onAdd: () => void;
}) {
  const [sort, setSort] = useState<SortKey>("level");
  const [group, setGroup] = useState("all");
  const rows = useMemo(() => {
    const filtered = contacts.filter((contact) => {
      if (group !== "all" && contact.group !== group) return false;
      return matchesContactQuery(contact, query);
    });
    const ranked = sort === "level" ? sortContacts(filtered) : filtered.slice();
    if (sort === "name") ranked.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "title") ranked.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "group") ranked.sort((a, b) => groupLabel(a.group).localeCompare(groupLabel(b.group)) || a.name.localeCompare(b.name));
    return ranked;
  }, [contacts, query, group, sort]);

  return (
    <div>
      <div className="sheet-tools">
        <select className="plain-select" aria-label="Filter by group" value={group} onChange={(event) => setGroup(event.target.value)}>
          <option value="all">All groups</option>
          {GROUPS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <button className="primary" type="button" onClick={onAdd}>
          Add person
        </button>
        <span className="muted">
          {rows.length} of {contacts.length}
        </span>
      </div>
      {rows.length === 0 ? (
        <div className="empty-state">
          <h3>{contacts.length === 0 ? "No people on this account yet" : "No people match"}</h3>
          <p>Add the buying committee, or clear the search.</p>
          <button className="primary" type="button" onClick={onAdd}>
            Add person
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="sheet">
            <thead>
              <tr>
                <th>
                  <button className="sort-btn" type="button" onClick={() => setSort("name")}>
                    Name
                  </button>
                </th>
                <th>
                  <button className="sort-btn" type="button" onClick={() => setSort("title")}>
                    Title
                  </button>
                </th>
                <th>
                  <button className="sort-btn" type="button" onClick={() => setSort("group")}>
                    Group
                  </button>
                </th>
                <th>
                  <button className="sort-btn" type="button" onClick={() => setSort("level")}>
                    Level
                  </button>
                </th>
                {showAccount && <th>Account</th>}
                <th>Relationship</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((contact) => {
                const href = mailto(contact.email);
                const accountId = contact.accountId ?? "";
                return (
                  <tr key={`${accountId}:${contact.id}`}>
                    <td>
                      <button className="sort-btn person-name" type="button" onClick={() => onOpen(contact.id, accountId)}>
                        {contact.name}
                      </button>
                    </td>
                    <td className="clip" title={contact.title}>
                      {contact.title}
                    </td>
                    <td>{groupLabel(contact.group)}</td>
                    <td>{contact.managementLevel}</td>
                    {showAccount && <td>{contact.accountName}</td>}
                    <td>
                      <select
                        className={`rel rel-${contact.relationshipStatus}`}
                        aria-label={`Relationship for ${contact.name}`}
                        value={contact.relationshipStatus}
                        onChange={(event) => onRelationship(contact.id, accountId, event.target.value)}
                      >
                        {optionsWithCurrent(RELATIONSHIPS, contact.relationshipStatus).map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {href ? (
                        <a className="person-email" href={href}>
                          {contact.email}
                        </a>
                      ) : (
                        <span className="muted">{contact.email || "—"}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function RelationshipMap({
  contacts,
  query,
  showAccount,
  activeId,
  onOpen,
}: {
  contacts: ListedContact[];
  query: string;
  showAccount: boolean;
  activeId: string | null;
  onOpen: (id: string, accountId: string) => void;
}) {
  const [level, setLevel] = useState("all");
  const filtered = contacts.filter((contact) => {
    if (level !== "all" && contact.managementLevel !== level) return false;
    return matchesContactQuery(contact, query);
  });
  const groups = new Map<string, ListedContact[]>();
  for (const contact of sortContacts(filtered)) {
    const list = groups.get(contact.group) ?? [];
    list.push(contact);
    groups.set(contact.group, list);
  }
  const ordered = [
    ...GROUPS.map((group) => group.id).filter((id) => groups.has(id)),
    ...[...groups.keys()].filter((id) => !GROUPS.some((group) => group.id === id)),
  ];
  const accents: Record<string, string> = {
    "executive-sponsors": "#1a6eb5",
    "networking-team": "#087d5b",
    security: "#6734c5",
    procurement: "#b2650c",
    "line-of-business": "#b81d41",
  };

  return (
    <div>
      <div className="map-tools">
        <button className={level === "all" ? "ghost is-active" : "ghost"} type="button" onClick={() => setLevel("all")}>
          All levels
        </button>
        {LEVELS.map((item) => (
          <button key={item} className={level === item ? "ghost" : "ghost"} type="button" onClick={() => setLevel(level === item ? "all" : item)} style={level === item ? { background: "var(--chip)" } : undefined}>
            {item}
          </button>
        ))}
        <span className="muted">
          {filtered.length} of {contacts.length}
        </span>
      </div>
      {ordered.length === 0 ? (
        <div className="empty-state">
          <h3>No people in this view</h3>
          <p>Relationship cards follow the group on each contact.</p>
        </div>
      ) : (
        <div className="map-grid">
          {ordered.map((group) => (
            <section className="map-col" key={group} style={{ ["--accent" as string]: accents[group] ?? "#64748b" }}>
              <header>
                <h3>{groupLabel(group)}</h3>
                <span className="muted">{groups.get(group)?.length}</span>
              </header>
              {groups.get(group)?.map((contact) => (
                <button
                  key={`${contact.accountId ?? ""}:${contact.id}`}
                  type="button"
                  className={contact.id === activeId ? "person-card is-open" : "person-card"}
                  onClick={() => onOpen(contact.id, contact.accountId ?? "")}
                >
                  <div className="person-top">
                    <strong>{contact.name}</strong>
                    <span className="level">{contact.managementLevel}</span>
                  </div>
                  <div className="person-title">{contact.title}</div>
                  {showAccount && contact.accountName ? <div className="person-account">{contact.accountName}</div> : null}
                  <span className={`rel rel-${contact.relationshipStatus}`}>{relationshipLabel(contact.relationshipStatus)}</span>
                  <div style={{ marginTop: 8 }}>
                    {contact.techTags.slice(0, 3).map((tag) => (
                      <span className="tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function optionsWithCurrent(options: { id: string; label: string }[], current: string) {
  if (options.some((item) => item.id === current)) return options;
  return [...options, { id: current, label: relationshipLabel(current) }];
}
