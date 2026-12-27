import type {
  Account,
  Contact,
  Filter,
  ImportResult,
  PillarGroup,
  RawFile,
  Status,
  Summary,
  Tech,
  Workspace,
} from "./types";

export const STORAGE_KEY = "cloud-control.heatmap.v1";
export const UI_KEY = "cloud-control.heatmap.ui";

export const PILLAR_COPY: Record<string, string> = {
  "AI-Ready Data Centers": "Power AI securely, at scale, anywhere",
  "Future-Proofed Workplaces": "Connect, secure, and simplify the workplace",
  "Digital Resilience": "Stay up and running through disruption",
};

export const STATUS_ORDER: Status[] = ["installed", "pursuit", "blocked", "declined", "open"];

export const STATUS_LABEL: Record<Status, { badge: string; legend: string }> = {
  open: { badge: "Open", legend: "Not engaged" },
  installed: { badge: "Installed", legend: "Installed / adopted" },
  pursuit: { badge: "Pursuit", legend: "Active pursuit" },
  blocked: { badge: "Blocked", legend: "Blocked" },
  declined: { badge: "Declined", legend: "Declined" },
};

export const GROUPS: { id: string; label: string }[] = [
  { id: "executive-sponsors", label: "Executive sponsors" },
  { id: "networking-team", label: "Networking team" },
  { id: "security", label: "Security" },
  { id: "procurement", label: "Procurement" },
  { id: "line-of-business", label: "Line of business" },
];

export const RELATIONSHIPS: { id: string; label: string }[] = [
  { id: "unknown", label: "Unknown" },
  { id: "engaged", label: "Engaged" },
  { id: "champion", label: "Champion" },
  { id: "neutral", label: "Neutral" },
  { id: "blocker", label: "Blocker" },
  { id: "not_engaged", label: "Not engaged" },
];

export const LEVELS = ["C-Level", "VP", "Director", "Manager", "Individual"];

export const BRANDS = [
  "204 70% 38%",
  "262 62% 48%",
  "152 64% 28%",
  "28 78% 38%",
  "340 68% 42%",
  "199 78% 32%",
];

const CATEGORY_TAGS: Record<string, string[]> = {
  "AI Infrastructure": ["AI infrastructure"],
  "Data Center Networking": ["Data center"],
  "Data Center Security": ["Data center", "Cybersecurity"],
  "Cloud Control Enablement": ["Data center"],
  "Campus Networking": ["Campus networking"],
  "Wireless & Mobility": ["Wireless"],
  "WAN, Branch & Edge": ["Campus networking"],
  "Workplace Security": ["Cybersecurity", "Zero trust"],
  Observability: ["Observability"],
  "Security Operations": ["Cybersecurity", "Zero trust"],
  "Automation & AgenticOps": ["AI infrastructure"],
  "Resilience Services": ["Observability"],
};

const LEVEL_RANK: Record<string, number> = {
  "C-Level": 0,
  VP: 1,
  Director: 2,
  Manager: 3,
  Individual: 4,
};

export function slug(value: string): string {
  const s = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return s || "item";
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "•";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function suggestShort(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((word) => !/^(of|the|and|&|for)$/i.test(word));
  if (!parts.length) return "NEW";
  if (parts.length === 1) return parts[0].slice(0, 4).toUpperCase();
  return parts
    .slice(0, 4)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

export function groupLabel(id: string): string {
  return GROUPS.find((group) => group.id === id)?.label ?? titleize(id);
}

export function relationshipLabel(id: string): string {
  return RELATIONSHIPS.find((item) => item.id === id)?.label ?? titleize(id);
}

export function titleize(value: string): string {
  const cleaned = value.replace(/[-_]+/g, " ").trim();
  if (!cleaned) return "Ungrouped";
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function mailto(email: string): string | null {
  const trimmed = email.trim();
  if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(trimmed)) return null;
  return `mailto:${trimmed}`;
}

export function parseStatus(value: unknown): Status {
  const v = String(value ?? "")
    .trim()
    .toLowerCase();
  if (["installed", "installed / adopted", "install base", "adopted"].includes(v)) return "installed";
  if (["active pursuit", "pursuit", "in pursuit"].includes(v)) return "pursuit";
  if (v === "blocked") return "blocked";
  if (v === "declined") return "declined";
  return "open";
}

export function statusToRaw(status: Status): string {
  switch (status) {
    case "installed":
      return "Installed / adopted";
    case "pursuit":
      return "Active pursuit";
    case "blocked":
      return "Blocked";
    case "declined":
      return "Declined";
    default:
      return "Not engaged";
  }
}

export function parseHorizon(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/d$/i, "").trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(9999, Math.round(n));
}

function str(value: unknown, max = 500): string {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  return text.slice(0, max);
}

function strList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => str(item, 80)).filter(Boolean);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function summarize(rows: Tech[]): Summary {
  const summary: Summary = {
    total: rows.length,
    open: 0,
    installed: 0,
    pursuit: 0,
    blocked: 0,
    declined: 0,
    touched: 0,
    percent: 0,
  };
  for (const row of rows) summary[row.status] += 1;
  summary.touched = summary.total - summary.open;
  const denom = summary.total - summary.declined;
  summary.percent = denom <= 0 ? 0 : Math.round(((summary.installed + summary.pursuit) / denom) * 100);
  return summary;
}

export function matchesFilter(row: Tech, filter: Filter): boolean {
  if (filter === "all") return true;
  if (filter === "engaged") return row.status === "installed" || row.status === "pursuit";
  if (filter === "blocked_declined") return row.status === "blocked" || row.status === "declined";
  return row.status === filter;
}

function includesQuery(parts: string[], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = parts.join("\n").toLowerCase();
  if (hay.includes(q)) return true;
  const folded = q.replace(/[^a-z0-9]+/g, "");
  if (folded.length < 2) return false;
  return hay.replace(/[^a-z0-9]+/g, "").includes(folded);
}

export function matchesTechQuery(row: Tech, query: string): boolean {
  return includesQuery(
    [
      row.technology,
      row.category,
      row.pillar,
      row.notes,
      row.competitor,
      row.businessOwner,
      row.technicalOwner,
      row.execSponsor,
      row.estimatedValue,
    ],
    query,
  );
}

export function matchesContactQuery(contact: Contact, query: string): boolean {
  return includesQuery(
    [
      contact.name,
      contact.title,
      contact.email,
      contact.department,
      contact.notes,
      contact.jobFunction,
      contact.group,
      contact.managementLevel,
      contact.techTags.join(" "),
      contact.tags.join(" "),
    ],
    query,
  );
}

export function groupRows(rows: Tech[]): PillarGroup[] {
  const pillars: PillarGroup[] = [];
  for (const row of rows) {
    let pillar = pillars.find((item) => item.pillar === row.pillar);
    if (!pillar) {
      pillar = { pillar: row.pillar, categories: [] };
      pillars.push(pillar);
    }
    let category = pillar.categories.find((item) => item.category === row.category);
    if (!category) {
      category = { category: row.category, rows: [] };
      pillar.categories.push(category);
    }
    category.rows.push(row);
  }
  return pillars;
}

export function visibleRows(rows: Tech[], filter: Filter, query: string): Tech[] {
  return rows.filter((row) => matchesFilter(row, filter) && matchesTechQuery(row, query));
}

export function categoryTags(category: string): string[] {
  return CATEGORY_TAGS[category] ?? [];
}

export function contactsForTech(contacts: Contact[], tech: Tech): Contact[] {
  const tags = categoryTags(tech.category).map((tag) => tag.toLowerCase());
  if (!tags.length) return [];
  return contacts.filter((contact) =>
    contact.techTags.some((tag) => tags.includes(tag.toLowerCase())),
  );
}

export function sortContacts<T extends Contact>(contacts: T[]): T[] {
  return contacts.slice().sort((a, b) => {
    const level = (LEVEL_RANK[a.managementLevel] ?? 9) - (LEVEL_RANK[b.managementLevel] ?? 9);
    if (level !== 0) return level;
    return a.name.localeCompare(b.name);
  });
}

export function normalizeTech(input: unknown, index: number): Tech | null {
  if (!isRecord(input)) return null;
  const technology = str(input.technology ?? input.name, 160).trim();
  if (!technology) return null;
  const pillar = str(input.pillar, 120).trim() || "General";
  const category = str(input.category, 120).trim() || "General";
  const id = str(input.id, 80).trim() || `${slug(pillar)}--${slug(technology)}--${index}`;
  return {
    id,
    pillar,
    category,
    technology,
    status: parseStatus(input.status),
    horizonDays: parseHorizon(input.horizonDays ?? input.horizon_days),
    expectedClose: str(input.expectedClose ?? input.expected_close, 40),
    estimatedValue: str(input.estimatedValue ?? input.estimated_value, 40),
    competitor: str(input.competitor, 80),
    businessOwner: str(input.businessOwner ?? input.business_owner, 120),
    technicalOwner: str(input.technicalOwner ?? input.technical_owner, 120),
    execSponsor: str(input.execSponsor ?? input.exec_sponsor, 120),
    decidedBy: str(input.decidedBy ?? input.decided_by, 120),
    decidedDate: str(input.decidedDate ?? input.decided_date, 40),
    notes: str(input.notes, 4000),
  };
}

export function normalizeContact(input: unknown, accountId: string, index: number): Contact | null {
  if (!isRecord(input)) return null;
  const name = str(input.name, 160).trim();
  if (!name) return null;
  const rawId = input.id;
  const id =
    typeof rawId === "number" && Number.isFinite(rawId)
      ? String(rawId)
      : str(rawId, 80).trim() || `${accountId}-person-${index}`;
  return {
    id,
    name,
    title: str(input.title, 240),
    email: str(input.email, 160),
    phone: str(input.phone, 40),
    notes: str(input.notes, 4000),
    role: str(input.role, 80),
    owner: str(input.owner, 120),
    department: str(input.department, 120),
    managementLevel: str(input.managementLevel, 40),
    jobFunction: str(input.jobFunction, 120),
    relationshipStatus: str(input.relationshipStatus, 40) || "unknown",
    relationshipStatusOther: str(input.relationshipStatusOther, 80),
    group: str(input.group, 80) || "ungrouped",
    tags: strList(input.tags),
    techTags: strList(input.techTags),
    zoominfoPersonId: str(input.zoominfoPersonId, 40) || undefined,
    source: str(input.source, 40) || undefined,
    importedAt: str(input.importedAt, 40) || undefined,
  };
}

export function normalizeAccount(input: unknown, fallbackRows?: unknown[]): Account | null {
  if (!isRecord(input)) return null;
  const name = str(input.name, 160).trim();
  if (!name) return null;
  const id = str(input.id, 80).trim() || slug(name);
  const rowSource = Array.isArray(input.rows) ? input.rows : fallbackRows ?? [];
  const contactSource = Array.isArray(input.contacts) ? input.contacts : [];
  const rows: Tech[] = [];
  rowSource.forEach((row, index) => {
    const tech = normalizeTech(row, index);
    if (tech) rows.push(tech);
  });
  const contacts: Contact[] = [];
  contactSource.forEach((contact, index) => {
    const person = normalizeContact(contact, id, index);
    if (person) contacts.push(person);
  });
  return {
    id,
    name,
    shortName: str(input.shortName, 12).trim() || suggestShort(name),
    segment: str(input.segment, 160),
    notes: str(input.notes, 4000),
    domain: str(input.domain, 120),
    brandPrimary: str(input.brandPrimary, 40) || BRANDS[0],
    brandAccent: str(input.brandAccent, 40),
    zoominfoCompanyId: str(input.zoominfoCompanyId, 40) || undefined,
    logoUrl: str(input.logoUrl, 200) || undefined,
    contacts,
    rows: dedupeTechIds(rows),
  };
}

function dedupeTechIds(rows: Tech[]): Tech[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    let id = row.id;
    while (seen.has(id)) id = `${row.id}-${seen.size}`;
    seen.add(id);
    return id === row.id ? row : { ...row, id };
  });
}

export function workspaceFromRaw(raw: RawFile, name = "Account command center"): Workspace {
  const accountRecord = isRecord(raw.account) ? raw.account : null;
  const account = normalizeAccount(
    accountRecord ? { ...accountRecord, contacts: raw.contacts, rows: raw.rows } : null,
    raw.rows,
  );
  if (!account) {
    return { version: 1, name, activeAccountId: "", accounts: [] };
  }
  return { version: 1, name, activeAccountId: account.id, accounts: [account] };
}

export function sanitizeWorkspace(input: unknown): Workspace | null {
  if (!isRecord(input) || !Array.isArray(input.accounts)) return null;
  const accounts = input.accounts
    .map((account) => normalizeAccount(account))
    .filter((account): account is Account => !!account);
  if (!accounts.length) return null;
  const requested = str(input.activeAccountId, 80);
  const activeAccountId = accounts.some((account) => account.id === requested) ? requested : accounts[0].id;
  return {
    version: 1,
    name: str(input.name, 80).trim() || "Account command center",
    activeAccountId,
    accounts,
  };
}

export function parseImport(input: unknown): ImportResult {
  if (!isRecord(input)) return { kind: "error", message: "That file is not a JSON object." };
  if (input.version === 1 && Array.isArray(input.accounts)) {
    const workspace = sanitizeWorkspace(input);
    if (!workspace) return { kind: "error", message: "The workspace file has no accounts." };
    return { kind: "workspace", workspace };
  }
  if (isRecord(input.account) || Array.isArray(input.rows)) {
    const account = normalizeAccount(
      isRecord(input.account) ? { ...input.account, contacts: input.contacts, rows: input.rows } : null,
      Array.isArray(input.rows) ? input.rows : undefined,
    );
    if (!account) return { kind: "error", message: "The account file needs a name and technology rows." };
    return { kind: "account", account };
  }
  return {
    kind: "error",
    message: "Use a workspace export or an account file with account, contacts, and rows.",
  };
}

export function toPeerFile(account: Account): RawFile {
  return {
    account: {
      id: account.id,
      name: account.name,
      shortName: account.shortName,
      segment: account.segment,
      notes: account.notes,
      domain: account.domain,
      zoominfoCompanyId: account.zoominfoCompanyId ?? "",
      logoUrl: account.logoUrl ?? "",
      brandPrimary: account.brandPrimary,
      brandAccent: account.brandAccent,
    },
    contacts: account.contacts.map((contact) => ({
      id: /^\d+$/.test(contact.id) ? Number(contact.id) : contact.id,
      accountId: account.id,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone,
      notes: contact.notes,
      role: contact.role,
      owner: contact.owner,
      department: contact.department,
      managementLevel: contact.managementLevel,
      zoominfoPersonId: contact.zoominfoPersonId ?? "",
      jobFunction: contact.jobFunction,
      importedAt: contact.importedAt ?? "",
      source: contact.source ?? "",
      relationshipStatus: contact.relationshipStatus,
      relationshipStatusOther: contact.relationshipStatusOther,
      group: contact.group,
      tags: contact.tags,
      techTags: contact.techTags,
    })),
    rows: account.rows.map((row) => ({
      account: account.name,
      pillar: row.pillar,
      category: row.category,
      technology: row.technology,
      status: statusToRaw(row.status),
      horizon_days: row.horizonDays ?? "",
      expected_close: row.expectedClose,
      estimated_value: row.estimatedValue,
      competitor: row.competitor,
      business_owner: row.businessOwner,
      technical_owner: row.technicalOwner,
      exec_sponsor: row.execSponsor,
      decided_by: row.decidedBy,
      decided_date: row.decidedDate,
      notes: row.notes,
    })),
  };
}

export function blankCatalog(rows: Tech[]): Tech[] {
  return rows.map((row) => ({
    ...row,
    status: "open" as const,
    horizonDays: null,
    expectedClose: "",
    estimatedValue: "",
    competitor: "",
    businessOwner: "",
    technicalOwner: "",
    execSponsor: "",
    decidedBy: "",
    decidedDate: "",
    notes: "",
  }));
}

export function createAccount(name: string, segment: string, catalog: Tech[], index: number): Account {
  const trimmed = name.trim();
  return {
    id: uid("acct"),
    name: trimmed,
    shortName: suggestShort(trimmed),
    segment: segment.trim(),
    notes: "",
    domain: "",
    brandPrimary: BRANDS[index % BRANDS.length],
    brandAccent: "",
    contacts: [],
    rows: blankCatalog(catalog),
  };
}

export function createContact(partial: Pick<Contact, "name"> & Partial<Contact>): Contact {
  return {
    id: uid("person"),
    name: partial.name.trim(),
    title: partial.title ?? "",
    email: partial.email ?? "",
    phone: partial.phone ?? "",
    notes: partial.notes ?? "",
    role: partial.role ?? "",
    owner: partial.owner ?? "",
    department: partial.department ?? "",
    managementLevel: partial.managementLevel ?? "",
    jobFunction: partial.jobFunction ?? "",
    relationshipStatus: partial.relationshipStatus ?? "unknown",
    relationshipStatusOther: partial.relationshipStatusOther ?? "",
    group: partial.group ?? "executive-sponsors",
    tags: partial.tags ?? [],
    techTags: partial.techTags ?? [],
  };
}

export function createTech(pillar: string, category: string, technology: string, rows: Tech[]): Tech {
  const name = technology.trim();
  const base = slug(name);
  const id = rows.some((row) => row.id === base) ? uid("tech") : base;
  return {
    id,
    pillar,
    category: category.trim() || "General",
    technology: name,
    status: "open",
    horizonDays: null,
    expectedClose: "",
    estimatedValue: "",
    competitor: "",
    businessOwner: "",
    technicalOwner: "",
    execSponsor: "",
    decidedBy: "",
    decidedDate: "",
    notes: "",
  };
}

export function moveAccount(accounts: Account[], id: string, direction: -1 | 1): Account[] {
  const index = accounts.findIndex((account) => account.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= accounts.length) return accounts;
  const next = accounts.slice();
  const [account] = next.splice(index, 1);
  next.splice(target, 0, account);
  return next;
}

export function reorderAccounts(accounts: Account[], fromId: string, toId: string): Account[] {
  if (fromId === toId) return accounts;
  const from = accounts.findIndex((account) => account.id === fromId);
  const to = accounts.findIndex((account) => account.id === toId);
  if (from < 0 || to < 0) return accounts;
  const next = accounts.slice();
  const [account] = next.splice(from, 1);
  next.splice(to, 0, account);
  return next;
}

export const UNSPECIFIED_SEGMENT = "Unspecified";

export function accountSegment(account: Pick<Account, "segment">): string {
  const segment = account.segment.trim();
  return segment || UNSPECIFIED_SEGMENT;
}

export function segmentChoices(accounts: Account[]): { segment: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const account of accounts) {
    const segment = accountSegment(account);
    counts.set(segment, (counts.get(segment) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: "base" }))
    .map(([segment, count]) => ({ segment, count }));
}

export function accountsInSegments(accounts: Account[], segments: string[]): Account[] {
  if (!segments.length) return accounts;
  const chosen = new Set(segments);
  return accounts.filter((account) => chosen.has(accountSegment(account)));
}

export function sortAccounts(accounts: Account[], direction: "asc" | "desc"): Account[] {
  const factor = direction === "asc" ? 1 : -1;
  return accounts.slice().sort((a, b) => {
    const byName = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    return factor * byName || a.id.localeCompare(b.id);
  });
}

export function moveTech(rows: Tech[], id: string, direction: -1 | 1): Tech[] {
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) return rows;
  const row = rows[index];
  const siblings = rows
    .map((item, itemIndex) => ({ item, itemIndex }))
    .filter((entry) => entry.item.pillar === row.pillar && entry.item.category === row.category);
  const position = siblings.findIndex((entry) => entry.item.id === id);
  const target = siblings[position + direction];
  if (!target) return rows;
  const next = rows.slice();
  next[index] = rows[target.itemIndex];
  next[target.itemIndex] = rows[index];
  return next;
}

export function horizonLabel(days: number | null): string | null {
  if (!days) return null;
  return `${days}d`;
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function activeAccount(workspace: Workspace): Account | null {
  return (
    workspace.accounts.find((account) => account.id === workspace.activeAccountId) ??
    workspace.accounts[0] ??
    null
  );
}
