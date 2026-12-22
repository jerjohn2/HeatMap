import { useCallback, useEffect, useRef, useState } from "react";
import { ContactSheet, RelationshipMap } from "./ui/People";
import { Drawer } from "./ui/Drawer";
import { HeatMap } from "./ui/HeatMap";
import { IconClose, IconDownload, IconGear, IconMoon, IconSearch, IconSun, IconUsers, Mark } from "./ui/icons";
import { Modal, StatusMenu } from "./ui/Overlays";
import { Sidebar } from "./ui/Sidebar";
import {
  GROUPS,
  LEVELS,
  activeAccount,
  createAccount,
  createContact,
  createTech,
  downloadJson,
  moveAccount,
  moveTech,
  reorderAccounts,
  sortAccounts,
  parseImport,
  slug,
  toPeerFile,
  visibleRows,
} from "./logic";
import { loadUi, loadWorkspace, saveUi, saveWorkspace, seedWorkspace } from "./storage";
import type { Account, Contact, Filter, TabId, Tech, Workspace } from "./types";

type DialogState =
  | null
  | { kind: "add-tech"; pillar: string }
  | { kind: "add-account" }
  | { kind: "add-person" }
  | { kind: "message"; title: string; body: string }
  | {
      kind: "confirm";
      title: string;
      body: string;
      confirmLabel: string;
      danger?: boolean;
      run: () => void;
    };

type DrawerState = null | { kind: "tech"; id: string } | { kind: "contact"; id: string } | { kind: "account" };

const PRESETS: { id: Filter; label: string; dots: Array<"installed" | "pursuit" | "blocked" | "declined" | "open"> }[] = [
  { id: "all", label: "Full catalog", dots: ["installed", "pursuit", "open", "blocked", "declined"] },
  { id: "engaged", label: "Engaged", dots: ["installed", "pursuit"] },
  { id: "pursuit", label: "Pursuit", dots: ["pursuit"] },
  { id: "installed", label: "Install base", dots: ["installed"] },
  { id: "blocked_declined", label: "Blocked / declined", dots: ["blocked", "declined"] },
];

export function App() {
  const [workspace, setWorkspace] = useState<Workspace>(() => loadWorkspace());
  const [ui, setUi] = useState(() => loadUi());
  const [tab, setTab] = useState<TabId>("heat");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [statusMenu, setStatusMenu] = useState<{ id: string; top: number; left: number } | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const [gearOpen, setGearOpen] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "error">("saved");
  const [dropping, setDropping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<(text: string, filename: string) => void>(() => {});

  const account = activeAccount(workspace);

  const update = useCallback((fn: (draft: Workspace) => void) => {
    setWorkspace((prev) => {
      const next = structuredClone(prev);
      fn(next);
      setSaveState(saveWorkspace(next) ? "saved" : "error");
      return next;
    });
  }, []);

  const patchAccount = useCallback(
    (fn: (account: Account) => void) => {
      update((draft) => {
        const current = draft.accounts.find((item) => item.id === draft.activeAccountId);
        if (current) fn(current);
      });
    },
    [update],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = ui.theme;
    saveUi(ui);
  }, [ui]);

  useEffect(() => {
    document.title = account ? `${account.shortName} · Cloud Control` : "Cloud Control";
  }, [account]);

  useEffect(() => {
    canvasRef.current?.scrollTo(0, 0);
  }, [account?.id, tab]);

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-popover]")) return;
      setDataOpen(false);
      setTeamOpen(false);
      setGearOpen(false);
      setStatusMenu(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDataOpen(false);
        setTeamOpen(false);
        setGearOpen(false);
        setStatusMenu(null);
        setDialog(null);
        setDrawer(null);
      }
      if (event.key === "/" && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        document.getElementById("catalog-search")?.focus();
      }
    }
    function onDragOver(event: DragEvent) {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      setDropping(true);
    }
    function onDragLeave() {
      setDropping(false);
    }
    function onDrop(event: DragEvent) {
      event.preventDefault();
      setDropping(false);
      const file = event.dataTransfer?.files?.[0];
      if (!file) return;
      void file.text().then((text) => importRef.current(text, file.name));
    }
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  importRef.current = (text: string) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setDialog({ kind: "message", title: "Couldn't read that file", body: "The file is not valid JSON." });
      return;
    }
    const result = parseImport(parsed);
    if (result.kind === "error") {
      setDialog({ kind: "message", title: "Import didn't match", body: result.message });
      return;
    }
    if (result.kind === "workspace") {
      const incoming = result.workspace;
      setDialog({
        kind: "confirm",
        title: "Replace the command center?",
        body: `This replaces the ${workspace.accounts.length} account${workspace.accounts.length === 1 ? "" : "s"} saved in this browser.`,
        confirmLabel: "Replace",
        danger: true,
        run: () => {
          update((draft) => {
            draft.name = incoming.name;
            draft.accounts = incoming.accounts;
            draft.activeAccountId = incoming.activeAccountId;
          });
          setDrawer(null);
        },
      });
      return;
    }
    const incoming = result.account;
    const exists = workspace.accounts.some((item) => item.id === incoming.id);
    setDialog({
      kind: "confirm",
      title: exists ? `Replace ${incoming.name}?` : `Add ${incoming.name}?`,
      body: exists
        ? "The account with this id will be replaced by the file. Other accounts stay as they are."
        : `${incoming.rows.length} technologies and ${incoming.contacts.length} people will be added.`,
      confirmLabel: exists ? "Replace account" : "Add account",
      danger: exists,
      run: () => {
        update((draft) => {
          const index = draft.accounts.findIndex((item) => item.id === incoming.id);
          if (index >= 0) draft.accounts[index] = incoming;
          else draft.accounts.push(incoming);
          draft.activeAccountId = incoming.id;
        });
        setDrawer(null);
        setTab("heat");
      },
    });
  };

  function closeMenus() {
    setDataOpen(false);
    setTeamOpen(false);
    setGearOpen(false);
    setStatusMenu(null);
  }

  function openStatus(id: string, anchor: HTMLElement) {
    const rect = anchor.getBoundingClientRect();
    const width = 240;
    const left = Math.min(window.innerWidth - width - 12, Math.max(12, rect.right - width));
    const estimated = 320;
    const top = rect.bottom + estimated > window.innerHeight ? Math.max(8, rect.top - estimated) : rect.bottom + 6;
    setStatusMenu({ id, top, left });
    setDataOpen(false);
    setTeamOpen(false);
    setGearOpen(false);
  }

  function patchTech(id: string, partial: Partial<Tech>) {
    patchAccount((current) => {
      const row = current.rows.find((item) => item.id === id);
      if (!row) return;
      Object.assign(row, partial);
      if (partial.technology && partial.technology.trim()) row.technology = partial.technology.trim();
    });
  }

  function patchContact(id: string, partial: Partial<Contact>) {
    patchAccount((current) => {
      const person = current.contacts.find((item) => item.id === id);
      if (!person) return;
      Object.assign(person, partial);
      if (typeof partial.name === "string") person.name = partial.name.trim() || person.name;
    });
  }

  if (!account) {
    return (
      <div className="empty-state" style={{ margin: 40 }}>
        <h3>No accounts yet</h3>
        <button
          className="primary"
          type="button"
          onClick={() => {
            const starter = seedWorkspace().accounts[0];
            if (!starter) return;
            update((draft) => {
              draft.accounts = [starter];
              draft.activeAccountId = starter.id;
            });
          }}
        >
          Restore starter account
        </button>
      </div>
    );
  }

  const tech = drawer?.kind === "tech" ? account.rows.find((row) => row.id === drawer.id) ?? null : null;
  const contact = drawer?.kind === "contact" ? account.contacts.find((person) => person.id === drawer.id) ?? null : null;
  const menuTech = statusMenu ? account.rows.find((row) => row.id === statusMenu.id) : null;
  const shown = visibleRows(account.rows, filter, tab === "heat" ? query : "");
  const sponsors = account.contacts.filter((person) => person.managementLevel === "C-Level" || person.group === "executive-sponsors");

  return (
    <div className={ui.compact ? "app compact" : "app"}>
      <Sidebar
        workspaceName={workspace.name}
        accounts={workspace.accounts}
        activeId={account.id}
        filter={filter}
        onRename={(name) => update((draft) => void (draft.name = name || "Account command center"))}
        onSelect={(id) => {
          update((draft) => void (draft.activeAccountId = id));
          closeMenus();
        }}
        onAdd={() => {
          closeMenus();
          setDialog({ kind: "add-account" });
        }}
        onMove={(id, direction) => {
          update((draft) => {
            draft.accounts = moveAccount(draft.accounts, id, direction);
          });
        }}
        onReorder={(fromId, toId) => {
          update((draft) => {
            draft.accounts = reorderAccounts(draft.accounts, fromId, toId);
          });
        }}
        onSort={(direction) => {
          update((draft) => {
            draft.accounts = sortAccounts(draft.accounts, direction);
          });
        }}
        onFilter={(next) => {
          setFilter(next);
          setTab("heat");
        }}
      />
      <div className="main">
        <header className="topbar">
          <div className="identity">
            <Mark hsl={account.brandPrimary} letters={account.shortName} />
            <div>
              <h1>{account.name}</h1>
              <p>
                {account.segment || "Account"}
                <span className={saveState === "saved" ? "save-ok" : "save-bad"}>
                  {" "}
                  · {saveState === "saved" ? "Saved locally in this browser" : "Couldn't save in this browser"}
                </span>
              </p>
            </div>
          </div>
          <div className="tools">
            <div className="pop-wrap" data-popover>
              <button
                className="ghost"
                type="button"
                onClick={() => {
                  setTeamOpen((open) => !open);
                  setDataOpen(false);
                  setGearOpen(false);
                  setStatusMenu(null);
                }}
              >
                <IconUsers /> Account team
              </button>
              {teamOpen && (
                <div className="popover">
                  <div className="menu-note">
                    {account.contacts.length} people · {sponsors.filter((person) => person.managementLevel === "C-Level").length} at C-level
                  </div>
                  {GROUPS.map((group) => {
                    const count = account.contacts.filter((person) => person.group === group.id).length;
                    if (!count) return null;
                    return (
                      <button
                        key={group.id}
                        className="menu-item"
                        type="button"
                        onClick={() => {
                          setTab("map");
                          setTeamOpen(false);
                        }}
                      >
                        {group.label}
                        <span className="muted" style={{ marginLeft: "auto" }}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    className="menu-item"
                    type="button"
                    onClick={() => {
                      setTab("contacts");
                      setTeamOpen(false);
                    }}
                  >
                    Open contact sheet
                  </button>
                </div>
              )}
            </div>
            <div className="pop-wrap" data-popover>
              <button
                className="ghost square"
                type="button"
                aria-label="Settings"
                onClick={() => {
                  setGearOpen((open) => !open);
                  setDataOpen(false);
                  setTeamOpen(false);
                  setStatusMenu(null);
                }}
              >
                <IconGear />
              </button>
              {gearOpen && (
                <div className="popover">
                  <button
                    className="menu-item"
                    type="button"
                    onClick={() => setUi((prev) => ({ ...prev, compact: !prev.compact }))}
                  >
                    {ui.compact ? "Use comfortable rows" : "Use compact rows"}
                  </button>
                  <button
                    className="menu-item"
                    type="button"
                    onClick={() => {
                      setDrawer({ kind: "account" });
                      setGearOpen(false);
                    }}
                  >
                    Edit account details
                  </button>
                </div>
              )}
            </div>
            <label className="search">
              <IconSearch />
              <input
                id="catalog-search"
                value={query}
                placeholder={tab === "heat" ? "Search technologies, notes" : "Search people, titles, notes"}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query ? (
                <button className="icon-btn" type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                  <IconClose size={14} />
                </button>
              ) : null}
            </label>
            <div className="pop-wrap" data-popover>
              <button
                className="ghost"
                type="button"
                onClick={() => {
                  setDataOpen((open) => !open);
                  setTeamOpen(false);
                  setGearOpen(false);
                  setStatusMenu(null);
                }}
              >
                <IconDownload /> Data
              </button>
              {dataOpen && (
                <div className="popover wide">
                  <button className="menu-item" type="button" onClick={() => downloadJson(`${slug(account.shortName)}-heatmap.json`, toPeerFile(account))}>
                    Export this account
                  </button>
                  <button
                    className="menu-item"
                    type="button"
                    onClick={() => downloadJson("command-center.json", workspace)}
                  >
                    Export all accounts
                  </button>
                  <button className="menu-item" type="button" onClick={() => fileRef.current?.click()}>
                    Import JSON
                  </button>
                  <button
                    className="menu-item"
                    type="button"
                    onClick={() => {
                      setDataOpen(false);
                      setDialog({
                        kind: "confirm",
                        title: "Restore the MSK starter snapshot?",
                        body: "This replaces Memorial Sloan Kettering with the original file. Other accounts stay as they are.",
                        confirmLabel: "Restore snapshot",
                        danger: true,
                        run: () => {
                          const starter = seedWorkspace().accounts[0];
                          update((draft) => {
                            const index = draft.accounts.findIndex((item) => item.id === starter.id);
                            if (index >= 0) draft.accounts[index] = starter;
                            else draft.accounts.unshift(starter);
                            draft.activeAccountId = starter.id;
                          });
                          setDrawer(null);
                        },
                      });
                    }}
                  >
                    Restore MSK starter data
                  </button>
                  <div className="menu-note">
                    Edits save in this browser as you type. Export a JSON file before you switch computers. You can also drop a JSON file onto the page.
                  </div>
                </div>
              )}
            </div>
            <button
              className="ghost square"
              type="button"
              aria-label={ui.theme === "dark" ? "Use light background" : "Use dark background"}
              onClick={() => setUi((prev) => ({ ...prev, theme: prev.theme === "dark" ? "light" : "dark" }))}
            >
              {ui.theme === "dark" ? <IconSun /> : <IconMoon />}
            </button>
          </div>
        </header>
        <div className="tabbar">
          <div className="tabs" role="tablist">
            <button className={tab === "heat" ? "tab is-active" : "tab"} type="button" onClick={() => setTab("heat")}>
              Heat Map
            </button>
            <button className={tab === "contacts" ? "tab is-active" : "tab"} type="button" onClick={() => setTab("contacts")}>
              Contact Sheet <span className="count-pill">{account.contacts.length}</span>
            </button>
            <button className={tab === "map" ? "tab is-active" : "tab"} type="button" onClick={() => setTab("map")}>
              Relationship Map <span className="count-pill">{account.contacts.length}</span>
            </button>
          </div>
          {tab === "heat" && (
            <div className="presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={filter === preset.id ? "filter-chip is-active" : "filter-chip"}
                  onClick={() => setFilter(filter === preset.id && preset.id !== "all" ? "all" : preset.id)}
                >
                  <span className="dots">
                    {preset.dots.map((dot) => (
                      <i key={dot} className={`dot dot-${dot}`} />
                    ))}
                  </span>
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="canvas" ref={canvasRef}>
          {tab === "heat" && (
            <HeatMap
              allRows={account.rows}
              rows={shown}
              activeId={tech?.id ?? null}
              onOpen={(id) => {
                setDrawer({ kind: "tech", id });
                closeMenus();
              }}
              onStatus={openStatus}
              onAdd={(pillar) => {
                closeMenus();
                setDialog({ kind: "add-tech", pillar });
              }}
            />
          )}
          {tab === "contacts" && (
            <ContactSheet
              contacts={account.contacts}
              query={query}
              onOpen={(id) => setDrawer({ kind: "contact", id })}
              onRelationship={(id, status) => patchContact(id, { relationshipStatus: status })}
              onAdd={() => setDialog({ kind: "add-person" })}
            />
          )}
          {tab === "map" && (
            <RelationshipMap
              contacts={account.contacts}
              query={query}
              activeId={contact?.id ?? null}
              onOpen={(id) => setDrawer({ kind: "contact", id })}
            />
          )}
        </div>
      </div>

      {drawer && (drawer.kind === "account" || tech || contact) && (
        <Drawer
          account={account}
          tech={tech}
          contact={contact}
          mode={drawer.kind}
          onClose={() => setDrawer(null)}
          onTech={(partial) => tech && patchTech(tech.id, partial)}
          onContact={(partial) => contact && patchContact(contact.id, partial)}
          onAccount={(partial) => patchAccount((current) => Object.assign(current, partial))}
          onMove={(direction) => {
            if (!tech) return;
            patchAccount((current) => {
              current.rows = moveTech(current.rows, tech.id, direction);
            });
          }}
          onDeleteTech={() => {
            if (!tech) return;
            const name = tech.technology;
            setDialog({
              kind: "confirm",
              title: `Delete ${name}?`,
              body: "The technology leaves this account's catalog. Export a backup first if you might want it back.",
              confirmLabel: "Delete",
              danger: true,
              run: () => {
                patchAccount((current) => {
                  current.rows = current.rows.filter((row) => row.id !== tech.id);
                });
                setDrawer(null);
              },
            });
          }}
          onDeleteContact={() => {
            if (!contact) return;
            const name = contact.name;
            setDialog({
              kind: "confirm",
              title: `Remove ${name}?`,
              body: "The person leaves this account. Technology owner fields that mention them stay as written.",
              confirmLabel: "Remove",
              danger: true,
              run: () => {
                patchAccount((current) => {
                  current.contacts = current.contacts.filter((person) => person.id !== contact.id);
                });
                setDrawer(null);
              },
            });
          }}
          onDeleteAccount={() => {
            if (workspace.accounts.length < 2) {
              setDialog({
                kind: "message",
                title: "Keep at least one account",
                body: "Add another account before deleting this one, or restore the starter snapshot from Data.",
              });
              return;
            }
            setDialog({
              kind: "confirm",
              title: `Delete ${account.name}?`,
              body: "The account and its edits leave this browser. Other accounts stay.",
              confirmLabel: "Delete account",
              danger: true,
              run: () => {
                update((draft) => {
                  draft.accounts = draft.accounts.filter((item) => item.id !== account.id);
                  draft.activeAccountId = draft.accounts[0]?.id ?? "";
                });
                setDrawer(null);
              },
            });
          }}
          onOpenContact={(id) => setDrawer({ kind: "contact", id })}
        />
      )}

      {menuTech && statusMenu && (
        <StatusMenu
          tech={menuTech}
          top={statusMenu.top}
          left={statusMenu.left}
          onChange={(partial) => patchTech(menuTech.id, partial)}
          onClose={() => setStatusMenu(null)}
        />
      )}

      {dialog?.kind === "message" && (
        <Modal title={dialog.title} body={dialog.body} onClose={() => setDialog(null)}>
          <div className="modal-actions">
            <button className="primary" type="button" onClick={() => setDialog(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}
      {dialog?.kind === "confirm" && (
        <Modal title={dialog.title} body={dialog.body} onClose={() => setDialog(null)}>
          <div className="modal-actions">
            <button className="ghost" type="button" onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button
              className={dialog.danger ? "ghost danger" : "primary"}
              type="button"
              onClick={() => {
                dialog.run();
                setDialog(null);
              }}
            >
              {dialog.confirmLabel}
            </button>
          </div>
        </Modal>
      )}
      {dialog?.kind === "add-tech" && (
        <AddTechDialog
          pillar={dialog.pillar}
          categories={unique(account.rows.filter((row) => row.pillar === dialog.pillar).map((row) => row.category))}
          onClose={() => setDialog(null)}
          onCreate={(pillar, category, technology) => {
            const row = createTech(pillar, category, technology, account.rows);
            patchAccount((current) => {
              const last = current.rows.reduce((index, item, itemIndex) => (item.pillar === pillar ? itemIndex : index), -1);
              if (last < 0) current.rows.push(row);
              else current.rows.splice(last + 1, 0, row);
            });
            setDialog(null);
            setDrawer({ kind: "tech", id: row.id });
            setTab("heat");
          }}
        />
      )}
      {dialog?.kind === "add-account" && (
        <AddAccountDialog
          onClose={() => setDialog(null)}
          onCreate={(name, segment, copyCatalog) => {
            const created = createAccount(name, segment, copyCatalog ? account.rows : [], workspace.accounts.length);
            update((draft) => {
              draft.accounts.push(created);
              draft.activeAccountId = created.id;
            });
            setDialog(null);
            setTab("heat");
            setDrawer({ kind: "account" });
          }}
        />
      )}
      {dialog?.kind === "add-person" && (
        <AddPersonDialog
          onClose={() => setDialog(null)}
          onCreate={(name, title, group, level) => {
            const person = createContact({ name, title, group, managementLevel: level });
            patchAccount((current) => current.contacts.push(person));
            setDialog(null);
            setDrawer({ kind: "contact", id: person.id });
            setTab("contacts");
          }}
        />
      )}

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void file.text().then((text) => importRef.current(text, file.name));
        }}
      />
      {dropping && <div className="drop-hint">Drop a heatmap JSON file to import it</div>}
    </div>
  );
}

function unique(values: string[]) {
  return [...new Set(values)];
}

function AddTechDialog({
  pillar,
  categories,
  onClose,
  onCreate,
}: {
  pillar: string;
  categories: string[];
  onClose: () => void;
  onCreate: (pillar: string, category: string, technology: string) => void;
}) {
  const [pillarName, setPillarName] = useState(pillar);
  const [category, setCategory] = useState(categories[0] ?? "");
  const [custom, setCustom] = useState(categories.length === 0);
  const [customName, setCustomName] = useState("");
  const [technology, setTechnology] = useState("");
  const chosen = (custom ? customName : category).trim();
  return (
    <Modal
      title={pillar ? `Add to ${pillar}` : "Add a technology"}
      body="It lands in the catalog as Open. Change the status from the card."
      onClose={onClose}
    >
      {!pillar && (
        <label className="field">
          <span>Pillar</span>
          <input value={pillarName} autoFocus list="pillar-names" onChange={(event) => setPillarName(event.target.value)} />
          <datalist id="pillar-names">
            <option value="AI-Ready Data Centers" />
            <option value="Future-Proofed Workplaces" />
            <option value="Digital Resilience" />
          </datalist>
        </label>
      )}
      <label className="field">
        <span>Category</span>
        {custom ? (
          <input value={customName} autoFocus={!!pillar} onChange={(event) => setCustomName(event.target.value)} />
        ) : (
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        )}
      </label>
      <label className="checkline">
        <input type="checkbox" checked={custom} onChange={(event) => setCustom(event.target.checked)} />
        New category
      </label>
      <label className="field">
        <span>Technology</span>
        <input value={technology} onChange={(event) => setTechnology(event.target.value)} />
      </label>
      <div className="modal-actions">
        <button className="ghost" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="primary"
          type="button"
          disabled={!technology.trim() || !chosen || !pillarName.trim()}
          onClick={() => onCreate(pillarName.trim(), chosen, technology.trim())}
        >
          Add technology
        </button>
      </div>
    </Modal>
  );
}

function AddAccountDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, segment: string, copyCatalog: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [segment, setSegment] = useState("");
  const [copyCatalog, setCopyCatalog] = useState(true);
  return (
    <Modal title="Add an account" body="The new account starts with the same technology catalog, every row set to Open." onClose={onClose}>
      <label className="field">
        <span>Account name</span>
        <input value={name} autoFocus onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="field">
        <span>Segment</span>
        <input value={segment} placeholder="Healthcare — Academic medical center" onChange={(event) => setSegment(event.target.value)} />
      </label>
      <label className="checkline">
        <input type="checkbox" checked={copyCatalog} onChange={(event) => setCopyCatalog(event.target.checked)} />
        Copy the technology catalog
      </label>
      <div className="modal-actions">
        <button className="ghost" type="button" onClick={onClose}>
          Cancel
        </button>
        <button className="primary" type="button" disabled={!name.trim()} onClick={() => onCreate(name.trim(), segment.trim(), copyCatalog)}>
          Add account
        </button>
      </div>
    </Modal>
  );
}

function AddPersonDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (name: string, title: string, group: string, level: string) => void;
}) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [group, setGroup] = useState(GROUPS[0].id);
  const [level, setLevel] = useState(LEVELS[1]);
  return (
    <Modal title="Add a person" body="You can fill email, tags, and notes on the next panel. Relationship updates save immediately." onClose={onClose}>
      <label className="field">
        <span>Name</span>
        <input value={name} autoFocus onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="field">
        <span>Title</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <div className="grid-2">
        <label className="field">
          <span>Group</span>
          <select value={group} onChange={(event) => setGroup(event.target.value)}>
            {GROUPS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Level</span>
          <select value={level} onChange={(event) => setLevel(event.target.value)}>
            {LEVELS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="modal-actions">
        <button className="ghost" type="button" onClick={onClose}>
          Cancel
        </button>
        <button className="primary" type="button" disabled={!name.trim()} onClick={() => onCreate(name.trim(), title.trim(), group, level)}>
          Add person
        </button>
      </div>
    </Modal>
  );
}
