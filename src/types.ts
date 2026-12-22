export type Status = "open" | "installed" | "pursuit" | "blocked" | "declined";

export type Filter =
  | "all"
  | "engaged"
  | "installed"
  | "pursuit"
  | "blocked"
  | "declined"
  | "open"
  | "blocked_declined";

export type Tech = {
  id: string;
  pillar: string;
  category: string;
  technology: string;
  status: Status;
  horizonDays: number | null;
  expectedClose: string;
  estimatedValue: string;
  competitor: string;
  businessOwner: string;
  technicalOwner: string;
  execSponsor: string;
  decidedBy: string;
  decidedDate: string;
  notes: string;
};

export type Contact = {
  id: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  notes: string;
  role: string;
  owner: string;
  department: string;
  managementLevel: string;
  jobFunction: string;
  relationshipStatus: string;
  relationshipStatusOther: string;
  group: string;
  tags: string[];
  techTags: string[];
  zoominfoPersonId?: string;
  source?: string;
  importedAt?: string;
};

export type Account = {
  id: string;
  name: string;
  shortName: string;
  segment: string;
  notes: string;
  domain: string;
  brandPrimary: string;
  brandAccent: string;
  zoominfoCompanyId?: string;
  logoUrl?: string;
  contacts: Contact[];
  rows: Tech[];
};

export type Workspace = {
  version: 1;
  name: string;
  activeAccountId: string;
  accounts: Account[];
};

export type RawFile = {
  version?: number;
  name?: string;
  activeAccountId?: string;
  accounts?: unknown[];
  account?: unknown;
  contacts?: unknown[];
  rows?: unknown[];
};

export type ImportResult =
  | { kind: "workspace"; workspace: Workspace }
  | { kind: "account"; account: Account }
  | { kind: "error"; message: string };

export type Summary = {
  total: number;
  open: number;
  installed: number;
  pursuit: number;
  blocked: number;
  declined: number;
  touched: number;
  percent: number;
};

export type PillarGroup = {
  pillar: string;
  categories: { category: string; rows: Tech[] }[];
};

export type TabId = "heat" | "contacts" | "map";
