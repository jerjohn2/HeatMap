import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  blankCatalog,
  contactsForTech,
  groupRows,
  accountSegment,
  accountsInSegments,
  moveAccount,
  parseImport,
  parseStatus,
  reorderAccounts,
  segmentChoices,
  sortAccounts,
  summarize,
  toPeerFile,
  visibleRows,
  workspaceFromRaw,
} from "../src/logic.ts";
import type { RawFile } from "../src/types.ts";

function pipelineCheck(rows: Parameters<typeof summarize>[0]) {
  const summary = summarize(rows);
  const denom = summary.total - summary.declined;
  const covered = summary.installed + summary.pursuit;
  return { summary, denom, covered };
}

const raw = JSON.parse(
  fs.readFileSync(fileURLToPath(new URL("../src/seed.json", import.meta.url)), "utf8"),
) as RawFile;

const workspace = workspaceFromRaw(raw);
const account = workspace.accounts[0];
assert.equal(account.id, "msk");
assert.equal(account.contacts.length, 67);
assert.equal(account.rows.length, 64);

const summary = summarize(account.rows);
assert.deepEqual(
  {
    installed: summary.installed,
    pursuit: summary.pursuit,
    blocked: summary.blocked,
    declined: summary.declined,
    open: summary.open,
    percent: summary.percent,
  },
  { installed: 15, pursuit: 12, blocked: 5, declined: 4, open: 28, percent: 45 },
);

const pillars = groupRows(account.rows);
assert.deepEqual(
  pillars.map((pillar) => {
    const rows = pillar.categories.flatMap((category) => category.rows);
    const stats = summarize(rows);
    return `${pillar.pillar}:${stats.touched}/${stats.total}`;
  }),
  [
    "AI-Ready Data Centers:11/19",
    "Future-Proofed Workplaces:14/25",
    "Digital Resilience:11/20",
  ],
);

assert.equal(parseStatus("Installed / adopted"), "installed");
assert.equal(parseStatus("Active pursuit"), "pursuit");
assert.equal(parseStatus("Not engaged"), "open");

const aci = account.rows.find((row) => row.technology === "Cisco ACI");
assert.ok(aci);
assert.equal(aci.status, "pursuit");
assert.equal(aci.horizonDays, 180);

const blocked = account.rows.find((row) => row.technology === "Splunk Enterprise");
assert.ok(blocked);
assert.equal(blocked.status, "blocked");
assert.equal(blocked.competitor, "Fortinet");

const pursuitOnly = visibleRows(account.rows, "pursuit", "");
assert.equal(pursuitOnly.length, 12);
const searched = visibleRows(account.rows, "all", "wifi");
assert.ok(searched.some((row) => row.technology === "Wi-Fi 7 Access Points"));

const roundTrip = parseImport(toPeerFile(account));
assert.equal(roundTrip.kind, "account");
if (roundTrip.kind === "account") {
  assert.equal(roundTrip.account.rows.length, 64);
  assert.equal(roundTrip.account.contacts.length, 67);
  assert.equal(summarize(roundTrip.account.rows).percent, 45);
  const again = roundTrip.account.rows.find((row) => row.technology === "Cisco ACI");
  assert.equal(again?.horizonDays, 180);
}

const blank = blankCatalog(account.rows);
assert.ok(blank.every((row) => row.status === "open" && row.notes === "" && row.horizonDays === null));

const tied = contactsForTech(account.contacts, account.rows.find((row) => row.category === "Observability")!);
assert.ok(tied.length > 0);
assert.ok(tied.every((contact) => contact.techTags.some((tag) => tag.toLowerCase() === "observability")));

const bad = parseImport({ hello: "nope" });
assert.equal(bad.kind, "error");

const named = ["Cedar", "Alpha", "Beta"].map((name, index) => ({
  ...account,
  id: name.toLowerCase(),
  name,
  shortName: name.slice(0, 3),
  contacts: [],
  rows: [],
}));
assert.deepEqual(
  sortAccounts(named, "asc").map((item) => item.name),
  ["Alpha", "Beta", "Cedar"],
);
assert.deepEqual(
  sortAccounts(named, "desc").map((item) => item.name),
  ["Cedar", "Beta", "Alpha"],
);
assert.deepEqual(
  moveAccount(named, "alpha", -1).map((item) => item.id),
  ["alpha", "cedar", "beta"],
);
assert.deepEqual(moveAccount(named, "cedar", -1).map((item) => item.id), ["cedar", "alpha", "beta"]);
assert.deepEqual(
  reorderAccounts(named, "beta", "cedar").map((item) => item.id),
  ["beta", "cedar", "alpha"],
);

const higher = {
  ...account,
  id: "higher",
  name: "Alpha University",
  segment: "Higher education",
  contacts: [],
  rows: account.rows.map((row) => ({ ...row, status: "open" as const, horizonDays: null, competitor: "", notes: "" })),
};
const unspecified = { ...account, id: "blank", name: "Open System", segment: "  ", contacts: [], rows: [] };
assert.equal(accountSegment(account), "Healthcare — Academic Cancer Center");
assert.equal(accountSegment(unspecified), "Unspecified");
assert.deepEqual(
  segmentChoices([account, higher, unspecified]).map((item) => item.segment),
  ["Healthcare — Academic Cancer Center", "Higher education", "Unspecified"],
);
assert.deepEqual(accountsInSegments([account, higher, unspecified], []).map((item) => item.id), ["msk", "higher", "blank"]);
assert.deepEqual(accountsInSegments([account, higher, unspecified], ["Higher education"]).map((item) => item.id), ["higher"]);
assert.deepEqual(
  accountsInSegments([account, higher, unspecified], ["Healthcare — Academic Cancer Center", "Unspecified"]).map((item) => item.id),
  ["msk", "blank"],
);
const healthcare = accountsInSegments([account, higher], ["Healthcare — Academic Cancer Center"]);
assert.equal(visibleRows(healthcare.flatMap((item) => item.rows), "pursuit", "").length, 12);
const combined = accountsInSegments([account, higher], ["Healthcare — Academic Cancer Center", "Higher education"]);
assert.equal(visibleRows(combined.flatMap((item) => item.rows), "installed", "").length, 15);
assert.equal(visibleRows(combined.flatMap((item) => item.rows), "pursuit", "aci").length, 1);
assert.equal(visibleRows(combined.flatMap((item) => item.rows), "open", "aci").length, 1);

const check = pipelineCheck(account.rows);
assert.equal(check.covered, 27);
assert.equal(check.denom, 60);

console.log("logic tests passed");
