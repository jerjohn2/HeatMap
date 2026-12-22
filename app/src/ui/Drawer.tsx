import type { ReactNode } from "react";
import {
  BRANDS,
  GROUPS,
  LEVELS,
  RELATIONSHIPS,
  STATUS_LABEL,
  STATUS_ORDER,
  contactsForTech,
  groupLabel,
  parseHorizon,
  relationshipLabel,
} from "../logic";
import type { Account, Contact, Status, Tech } from "../types";
import { IconClose } from "./icons";

export function Drawer({
  account,
  tech,
  contact,
  mode,
  onClose,
  onTech,
  onContact,
  onAccount,
  onMove,
  onDeleteTech,
  onDeleteContact,
  onDeleteAccount,
  onOpenContact,
}: {
  account: Account;
  tech: Tech | null;
  contact: Contact | null;
  mode: "tech" | "contact" | "account";
  onClose: () => void;
  onTech: (partial: Partial<Tech>) => void;
  onContact: (partial: Partial<Contact>) => void;
  onAccount: (partial: Partial<Account>) => void;
  onMove: (direction: -1 | 1) => void;
  onDeleteTech: () => void;
  onDeleteContact: () => void;
  onDeleteAccount: () => void;
  onOpenContact: (id: string) => void;
}) {
  const title = mode === "tech" ? "Technology" : mode === "contact" ? "Person" : "Account";
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={title}>
        <div className="drawer-head">
          <div>
            <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              {title}
            </div>
            <h2>
              {mode === "tech" ? tech?.technology : mode === "contact" ? contact?.name : account.name}
            </h2>
          </div>
          <button className="ghost square" type="button" aria-label="Close" onClick={onClose}>
            <IconClose />
          </button>
        </div>
        <div className="drawer-body">
          {mode === "tech" && tech && (
            <TechForm account={account} tech={tech} onTech={onTech} onOpenContact={onOpenContact} />
          )}
          {mode === "contact" && contact && <ContactForm contact={contact} onContact={onContact} />}
          {mode === "account" && <AccountForm account={account} onAccount={onAccount} />}
          <datalist id="people-names">
            {account.contacts.map((person) => (
              <option key={person.id} value={person.name} />
            ))}
          </datalist>
        </div>
        <div className="drawer-foot">
          {mode === "tech" && (
            <>
              <button className="ghost" type="button" onClick={() => onMove(-1)}>
                Move up
              </button>
              <button className="ghost" type="button" onClick={() => onMove(1)}>
                Move down
              </button>
              <button className="ghost danger" type="button" onClick={onDeleteTech} style={{ marginLeft: "auto" }}>
                Delete
              </button>
            </>
          )}
          {mode === "contact" && (
            <button className="ghost danger" type="button" onClick={onDeleteContact} style={{ marginLeft: "auto" }}>
              Delete person
            </button>
          )}
          {mode === "account" && (
            <button className="ghost danger" type="button" onClick={onDeleteAccount} style={{ marginLeft: "auto" }}>
              Delete account
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

function TechForm({
  account,
  tech,
  onTech,
  onOpenContact,
}: {
  account: Account;
  tech: Tech;
  onTech: (partial: Partial<Tech>) => void;
  onOpenContact: (id: string) => void;
}) {
  const pillars = unique(account.rows.map((row) => row.pillar));
  const categories = unique(account.rows.filter((row) => row.pillar === tech.pillar).map((row) => row.category));
  const people = contactsForTech(account.contacts, tech);
  return (
    <>
      <Field label="Technology">
        <input value={tech.technology} onChange={(event) => onTech({ technology: event.target.value.slice(0, 160) })} />
      </Field>
      <div className="grid-2">
        <Field label="Pillar">
          <select value={tech.pillar} onChange={(event) => onTech({ pillar: event.target.value })}>
            {pillars.map((pillar) => (
              <option key={pillar}>{pillar}</option>
            ))}
          </select>
        </Field>
        <Field label="Category">
          <select value={tech.category} onChange={(event) => onTech({ category: event.target.value })}>
            {!categories.includes(tech.category) && <option>{tech.category}</option>}
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Status">
        <div className="status-picks">
          {STATUS_ORDER.map((status) => (
            <button
              key={status}
              type="button"
              className={`status-pick ${status}${tech.status === status ? " is-active" : ""}`}
              onClick={() => onTech({ status })}
            >
              {STATUS_LABEL[status].legend}
            </button>
          ))}
        </div>
      </Field>
      {(tech.status === "pursuit" || tech.status === "blocked" || tech.status === "declined") && (
        <div className="grid-2">
          <Field label="Horizon (days)">
            <input
              type="number"
              min={1}
              max={9999}
              value={tech.horizonDays ?? ""}
              onChange={(event) => onTech({ horizonDays: parseHorizon(event.target.value) })}
            />
          </Field>
          <Field label="Competitor">
            <input value={tech.competitor} onChange={(event) => onTech({ competitor: event.target.value.slice(0, 80) })} />
          </Field>
        </div>
      )}
      <div className="grid-2">
        <Field label="Expected close">
          <input type="date" value={tech.expectedClose} onChange={(event) => onTech({ expectedClose: event.target.value })} />
        </Field>
        <Field label="Estimated value">
          <input value={tech.estimatedValue} onChange={(event) => onTech({ estimatedValue: event.target.value.slice(0, 40) })} />
        </Field>
      </div>
      <Field label="Business owner">
        <input list="people-names" value={tech.businessOwner} onChange={(event) => onTech({ businessOwner: event.target.value.slice(0, 120) })} />
      </Field>
      <Field label="Technical owner">
        <input list="people-names" value={tech.technicalOwner} onChange={(event) => onTech({ technicalOwner: event.target.value.slice(0, 120) })} />
      </Field>
      <Field label="Executive sponsor">
        <input list="people-names" value={tech.execSponsor} onChange={(event) => onTech({ execSponsor: event.target.value.slice(0, 120) })} />
      </Field>
      <div className="grid-2">
        <Field label="Decided by">
          <input value={tech.decidedBy} onChange={(event) => onTech({ decidedBy: event.target.value.slice(0, 120) })} />
        </Field>
        <Field label="Decided date">
          <input type="date" value={tech.decidedDate} onChange={(event) => onTech({ decidedDate: event.target.value })} />
        </Field>
      </div>
      <Field label="Notes">
        <textarea value={tech.notes} onChange={(event) => onTech({ notes: event.target.value.slice(0, 4000) })} />
      </Field>
      <Field label="People tagged for this area">
        {people.length === 0 ? (
          <span className="muted" style={{ fontWeight: 500 }}>
            No contacts carry a matching technology tag yet.
          </span>
        ) : (
          <div className="people-mini">
            {people.slice(0, 8).map((person) => (
              <button key={person.id} type="button" onClick={() => onOpenContact(person.id)}>
                {person.name}
                <small>{person.title}</small>
              </button>
            ))}
          </div>
        )}
      </Field>
    </>
  );
}

function ContactForm({ contact, onContact }: { contact: Contact; onContact: (partial: Partial<Contact>) => void }) {
  return (
    <>
      <Field label="Name">
        <input value={contact.name} onChange={(event) => onContact({ name: event.target.value.slice(0, 160) })} />
      </Field>
      <Field label="Title">
        <input value={contact.title} onChange={(event) => onContact({ title: event.target.value.slice(0, 240) })} />
      </Field>
      <div className="grid-2">
        <Field label="Email">
          <input value={contact.email} onChange={(event) => onContact({ email: event.target.value.slice(0, 160) })} />
        </Field>
        <Field label="Phone">
          <input value={contact.phone} onChange={(event) => onContact({ phone: event.target.value.slice(0, 40) })} />
        </Field>
      </div>
      <div className="grid-2">
        <Field label="Group">
          <select value={contact.group} onChange={(event) => onContact({ group: event.target.value })}>
            {withCurrent(GROUPS, contact.group, groupLabel).map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Level">
          <select value={contact.managementLevel} onChange={(event) => onContact({ managementLevel: event.target.value })}>
            <option value="">—</option>
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
            {contact.managementLevel && !LEVELS.includes(contact.managementLevel) && <option>{contact.managementLevel}</option>}
          </select>
        </Field>
      </div>
      <div className="grid-2">
        <Field label="Department">
          <input value={contact.department} onChange={(event) => onContact({ department: event.target.value.slice(0, 120) })} />
        </Field>
        <Field label="Job function">
          <input value={contact.jobFunction} onChange={(event) => onContact({ jobFunction: event.target.value.slice(0, 120) })} />
        </Field>
      </div>
      <Field label="Relationship">
        <select value={contact.relationshipStatus} onChange={(event) => onContact({ relationshipStatus: event.target.value })}>
          {withCurrent(RELATIONSHIPS, contact.relationshipStatus, relationshipLabel).map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Technology tags">
        <div>
          {contact.techTags.map((tag) => (
            <button
              key={tag}
              className="tag"
              type="button"
              onClick={() => onContact({ techTags: contact.techTags.filter((item) => item !== tag) })}
            >
              {tag} ×
            </button>
          ))}
        </div>
        <input
          placeholder="Add a tag and press Enter"
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            const value = event.currentTarget.value.trim().slice(0, 80);
            if (!value || contact.techTags.some((tag) => tag.toLowerCase() === value.toLowerCase())) return;
            onContact({ techTags: [...contact.techTags, value] });
            event.currentTarget.value = "";
          }}
        />
      </Field>
      <Field label="Notes">
        <textarea value={contact.notes} onChange={(event) => onContact({ notes: event.target.value.slice(0, 4000) })} />
      </Field>
    </>
  );
}

function AccountForm({ account, onAccount }: { account: Account; onAccount: (partial: Partial<Account>) => void }) {
  return (
    <>
      <Field label="Name">
        <input value={account.name} onChange={(event) => onAccount({ name: event.target.value.slice(0, 160) })} />
      </Field>
      <div className="grid-2">
        <Field label="Short name">
          <input value={account.shortName} onChange={(event) => onAccount({ shortName: event.target.value.slice(0, 12) })} />
        </Field>
        <Field label="Domain">
          <input value={account.domain} onChange={(event) => onAccount({ domain: event.target.value.slice(0, 120) })} />
        </Field>
      </div>
      <Field label="Segment">
        <input value={account.segment} onChange={(event) => onAccount({ segment: event.target.value.slice(0, 160) })} />
      </Field>
      <Field label="Color">
        <div className="swatches">
          {BRANDS.map((brand) => (
            <button
              key={brand}
              type="button"
              className={account.brandPrimary === brand ? "swatch is-active" : "swatch"}
              style={{ background: `hsl(${brand})` }}
              aria-label={brand}
              onClick={() => onAccount({ brandPrimary: brand })}
            />
          ))}
        </div>
      </Field>
      <Field label="Notes">
        <textarea value={account.notes} onChange={(event) => onAccount({ notes: event.target.value.slice(0, 4000) })} />
      </Field>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function withCurrent(options: { id: string; label: string }[], current: string, labelFor: (id: string) => string) {
  if (!current || options.some((item) => item.id === current)) return options;
  return [...options, { id: current, label: labelFor(current) }];
}

export type { Status };
