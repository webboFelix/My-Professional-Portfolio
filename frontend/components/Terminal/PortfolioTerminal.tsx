"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getPortfolioHealth,
  getPortfolioFacets,
  getPortfolioPage,
  getPortfolioRecord,
  getPortfolioStats,
  PortfolioApiError,
  type Certificate,
  type PortfolioCollection,
  type PortfolioRecord,
  type PortfolioStats,
} from "@/lib/portfolio";
import {
  aboutBullets,
  focusAreas,
  profile,
  skillGroups,
  tools,
} from "@/lib/profile";
import { TIMELINE } from "@/lib/api";

type Tone = "normal" | "success" | "info" | "warning" | "error";
type Cell = string | { label: string; href: string };
type Block =
  | { kind: "text"; text: string; tone?: Tone }
  | { kind: "table"; headers: string[]; rows: Cell[][] }
  | { kind: "link"; label: string; href: string }
  | { kind: "json"; text: string };
type CommandResult = { blocks: Block[]; ok?: boolean };
type OutputEntry = { command: string; blocks: Block[]; ok: boolean };
type ChainPart = { command: string; nextOperator: ";" | "&&" | null };
type Options = Record<string, string | true>;

const commandNames = [
  "about",
  "blog",
  "cat",
  "cd",
  "cert",
  "certs",
  "clear",
  "contact",
  "date",
  "education",
  "echo",
  "experience",
  "exit",
  "export",
  "find",
  "github",
  "help",
  "history",
  "hostname",
  "id",
  "labs",
  "location",
  "ls",
  "man",
  "neofetch",
  "ping",
  "posts",
  "profile",
  "project",
  "projects",
  "pwd",
  "resume",
  "search",
  "skills",
  "socials",
  "stats",
  "sudo",
  "top",
  "tree",
  "uname",
  "uptime",
  "version",
  "videos",
  "whoami",
];

const collectionNames: Record<string, PortfolioCollection> = {
  projects: "projects",
  labs: "labs",
  posts: "posts",
  blog: "posts",
  videos: "videos",
  certs: "certificates",
  certifications: "certificates",
};

const virtualSections = [
  "about",
  "projects",
  "labs",
  "posts",
  "videos",
  "certifications",
  "skills",
  "contact",
];

const manual: Record<string, string> = {
  about: "about — print the configured professional biography.",
  blog: "blog [--latest|--count|--category TAG] — alias for published posts.",
  cat: "cat about.md|profile.md|skills.md|contact.md — read a virtual portfolio file.",
  cd: "cd SECTION|.. — move within the virtual portfolio directory.",
  cert: "cert ID — show a published certificate by its database ID.",
  certs: "certs [--count|--latest|--issuer NAME|--category NAME] — list published certificates.",
  clear: "clear — clear visible terminal output; command history is retained.",
  contact: "contact — show configured public contact channels.",
  date: "date — show the current local date and time.",
  education: "education — show configured academic qualifications, if available.",
  experience: "experience [--timeline] — show configured experience records; the timeline option prints configured milestones, not employment history.",
  export: "export --json — export a bounded set of public portfolio data.",
  find: "find TERM — search public portfolio content.",
  github: "github — show the configured GitHub profile; live repository metrics are shown only if integrated.",
  labs: "labs [--count|--latest|--active|--category TAG|--page N] — list published security labs.",
  posts: "posts [--count|--latest|--category TAG|--page N] — list published posts.",
  project: "project ID — show a public project by its database ID.",
  projects: "projects [--count|--latest|--featured|--category NAME|--page N] — list public projects.",
  search: "search TERM — search public projects, labs, posts, videos, certificates and configured skills.",
  skills: "skills [--category NAME|--tools] — show configured skills and technologies.",
  stats: "stats [--projects|--certifications|--labs|--skills|--posts] — show live public counts.",
  videos: "videos [--count|--latest|--page N] — list published technical videos.",
  ping: "ping portfolio — check the real application and database health endpoint.",
};

const booleanOptions: Record<string, string[]> = {
  export: ["json"],
  experience: ["timeline"],
  labs: ["count", "latest", "active", "help"],
  posts: ["count", "latest", "help"],
  profile: ["full"],
  projects: ["count", "latest", "featured", "help"],
  skills: ["tools"],
  stats: ["projects", "certifications", "labs", "skills", "posts"],
  videos: ["count", "latest", "help"],
  certs: ["count", "latest", "help"],
};

const valueOptions: Record<string, string[]> = {
  labs: ["category", "page", "search"],
  posts: ["category", "page", "search"],
  projects: ["category", "page", "search"],
  skills: ["category"],
  certs: ["category", "issuer", "page", "search"],
  videos: ["category", "page", "search"],
};

const pageLimit = 20;
const maxCommandLength = 300;
const terminalVersion = "1.0.0";

function text(textValue: string, tone: Tone = "normal"): Block {
  return { kind: "text", text: textValue, tone };
}

function textResult(textValue: string, tone: Tone = "normal"): CommandResult {
  return { blocks: [text(textValue, tone)], ok: tone !== "error" };
}

function recordId(record: PortfolioRecord) {
  return typeof record.id === "string"
    ? record.id
    : typeof record.$id === "string"
      ? record.$id
      : "";
}

function valueAsText(value: unknown, fallback = "Not provided") {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function stringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function dateLabel(value: unknown) {
  if (typeof value !== "string" || !value) return "Not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function safeExternalHref(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function safeHttpsHref(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function parseChain(raw: string): ChainPart[] {
  const parts: ChainPart[] = [];
  let command = "";
  let quote: "'" | '"' | null = null;
  let escaped = false;

  for (let index = 0; index < raw.length; index += 1) {
    const character = raw[index];
    if (escaped) {
      command += character;
      escaped = false;
      continue;
    }
    if (character === "\\" && quote) {
      escaped = true;
      continue;
    }
    if (quote) {
      if (character === quote) quote = null;
      else command += character;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      continue;
    }
    if (character === "`" || (character === "$" && raw[index + 1] === "(")) {
      throw new Error("Shell expansion and command substitution are disabled.");
    }
    if ("|><".includes(character) || character === "\n" || character === "\r") {
      throw new Error("Pipes, redirection, and multiline shell input are disabled.");
    }
    if (character === ";") {
      if (!command.trim()) throw new Error("Command chain contains an empty command.");
      parts.push({ command: command.trim(), nextOperator: ";" });
      command = "";
      continue;
    }
    if (character === "&") {
      if (raw[index + 1] !== "&" || !command.trim()) {
        throw new Error("Only '&&' command chaining is supported.");
      }
      parts.push({ command: command.trim(), nextOperator: "&&" });
      command = "";
      index += 1;
      continue;
    }
    command += character;
  }

  if (quote || escaped) throw new Error("Unclosed quote or escape in command.");
  if (!command.trim()) {
    if (parts.length) throw new Error("Command chain cannot end with an operator.");
    return [];
  }
  parts.push({ command: command.trim(), nextOperator: null });
  return parts;
}

function tokenize(command: string) {
  const tokens: string[] = [];
  let token = "";
  let quote: "'" | '"' | null = null;
  let tokenStarted = false;

  for (let index = 0; index < command.length; index += 1) {
    const character = command[index];
    if (character === "\\" && quote && index + 1 < command.length) {
      token += command[index + 1];
      index += 1;
      tokenStarted = true;
      continue;
    }
    if (quote) {
      if (character === quote) quote = null;
      else token += character;
      tokenStarted = true;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      tokenStarted = true;
      continue;
    }
    if (/\s/.test(character)) {
      if (tokenStarted) tokens.push(token);
      token = "";
      tokenStarted = false;
      continue;
    }
    token += character;
    tokenStarted = true;
  }
  if (tokenStarted) tokens.push(token);
  return tokens;
}

function parseOptions(tokens: string[]) {
  const positional: string[] = [];
  const options: Options = {};
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    const equalsIndex = token.indexOf("=");
    if (equalsIndex > 2) {
      options[token.slice(2, equalsIndex)] = token.slice(equalsIndex + 1);
      continue;
    }
    const key = token.slice(2);
    if (!key) throw new Error("Invalid empty flag.");
    const next = tokens[index + 1];
    if (next && !next.startsWith("--")) {
      options[key] = next;
      index += 1;
    } else {
      options[key] = true;
    }
  }
  return { positional, options };
}

function validateOptions(command: string, options: Options) {
  const normalized = command === "blog" ? "posts" : command;
  const booleans = booleanOptions[normalized] ?? [];
  const values = valueOptions[normalized] ?? [];
  for (const [name, value] of Object.entries(options)) {
    if (booleans.includes(name) && value === true) continue;
    if (values.includes(name) && typeof value === "string" && value.trim()) continue;
    throw new Error(`Unsupported or invalid option for ${command}: --${name}`);
  }
}

function stringOption(options: Options, name: string) {
  const value = options[name];
  return typeof value === "string" ? value : undefined;
}

function positiveOption(options: Options, name: string, fallback = 1) {
  const value = stringOption(options, name);
  if (value === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(value) || Number(value) > 10000) {
    throw new Error(`--${name} must be a positive integer.`);
  }
  return Number(value);
}

function closestCommand(value: string) {
  const distance = (left: string, right: string) => {
    const row = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let i = 1; i <= left.length; i += 1) {
      let diagonal = row[0];
      row[0] = i;
      for (let j = 1; j <= right.length; j += 1) {
        const previous = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (left[i - 1] === right[j - 1] ? 0 : 1));
        diagonal = previous;
      }
    }
    return row[right.length];
  };
  return commandNames
    .map((name) => ({ name, score: distance(value, name) }))
    .filter(({ score }) => score <= 2)
    .sort((left, right) => left.score - right.score)
    .slice(0, 3)
    .map(({ name }) => name);
}

function parseRecordDate(record: PortfolioRecord) {
  return dateLabel(record.date ?? record.issueDate ?? record.createdAt);
}

function recordHref(
  record: PortfolioRecord,
  kind: "projects" | "labs" | "posts" | "videos" | "certificates",
) {
  const id = recordId(record);
  if (kind === "certificates") return `/certifications/${encodeURIComponent(id)}`;
  if (kind === "posts") {
    const slug = typeof record.slug === "string" ? record.slug : id;
    return `/posts/${encodeURIComponent(slug)}`;
  }
  if (kind === "videos") return "/videos";
  return `/${kind}/${encodeURIComponent(id)}`;
}

function displayList(
  records: PortfolioRecord[],
  kind: "projects" | "labs" | "posts" | "videos" | "certificates",
) {
  if (!records.length) return textResult("No public records match this request.", "info");

  const headers =
    kind === "projects"
      ? ["ID", "Project", "Date"]
      : kind === "labs"
        ? ["ID", "Lab", "Platform", "Difficulty"]
        : kind === "posts"
          ? ["ID", "Publication", "Date"]
          : kind === "videos"
            ? ["ID", "Video", "Date"]
            : ["ID", "Certificate", "Issuer", "Issued"];

  const rows = records.map((record) => {
    const id = recordId(record);
    const idCell: Cell = { label: id, href: recordHref(record, kind) };
    if (kind === "labs") {
      return [
        idCell,
        valueAsText(record.title),
        valueAsText(record.platform),
        valueAsText(record.difficulty),
      ];
    }
    if (kind === "certificates") {
      return [
        idCell,
        valueAsText(record.title),
        valueAsText(record.issuer),
        dateLabel(record.issueDate),
      ];
    }
    return [idCell, valueAsText(record.title), parseRecordDate(record)];
  });
  return {
    blocks: [
      { kind: "table", headers, rows },
      text(`Showing ${records.length} result(s). Use --page N to browse more.`),
    ],
  } satisfies CommandResult;
}

function exportRecord(
  record: PortfolioRecord,
  collection: PortfolioCollection,
) {
  const allowedFields: Record<PortfolioCollection, string[]> = {
    projects: [
      "description",
      "technologies",
      "date",
      "githubLink",
      "liveLink",
      "coverImage",
    ],
    labs: [
      "slug",
      "date",
      "difficulty",
      "platform",
      "tags",
      "writeUpPreview",
      "coverImage",
    ],
    posts: ["slug", "date", "excerpt", "tags", "readTime", "coverImage"],
    videos: [
      "slug",
      "date",
      "description",
      "thumbnailUrl",
      "tags",
      "duration",
      "cloudinaryUrl",
    ],
    certificates: [
      "issuer",
      "description",
      "credentialId",
      "credentialUrl",
      "certificateFileUrl",
      "thumbnailUrl",
      "issueDate",
      "expiryDate",
      "doesNotExpire",
      "skills",
      "category",
      "verificationStatus",
    ],
  };
  const result: Record<string, unknown> = {
    id: recordId(record),
    title: record.title,
  };
  for (const field of allowedFields[collection]) {
    if (record[field] === undefined) continue;
    if (
      collection === "certificates" &&
      ["credentialUrl", "certificateFileUrl", "thumbnailUrl"].includes(field)
    ) {
      const url = safeHttpsHref(record[field]);
      if (url) result[field] = url;
      continue;
    }
    result[field] = record[field];
  }
  return result;
}

export function PortfolioTerminal() {
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const activeRequestController = useRef<AbortController | null>(null);
  const startedAt = useRef(Date.now());
  const historyIndex = useRef(0);
  const [visible, setVisible] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState("~");
  const [commands, setCommands] = useState<string[]>([]);
  const [entries, setEntries] = useState<OutputEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState("Not connected");
  const [clock, setClock] = useState<Date | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    setClock(new Date());
    const timer = window.setInterval(() => setClock(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getPortfolioHealth(controller.signal)
      .then((health) => {
        if (active) {
          setConnection(
            health.status === "ok" && health.database === "connected"
              ? "Connected"
              : "Unavailable",
          );
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) setConnection("Unavailable");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const node = outputRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [entries, busy]);

  const loadPage = useCallback(
    async (
      collection: PortfolioCollection,
      options: {
        page?: number;
        limit?: number;
        search?: string;
        category?: string;
        issuer?: string;
      } = {},
    ) => {
      const result = await getPortfolioPage(
        collection,
        options,
        activeRequestController.current?.signal,
      );
      setConnection("Connected");
      return result;
    },
    [],
  );

  const loadStats = useCallback(async () => {
    const result = await getPortfolioStats(activeRequestController.current?.signal);
    setConnection("Connected");
    return result;
  }, []);

  const doSearch = useCallback(
    async (term: string) => {
      const collections: PortfolioCollection[] = [
        "projects",
        "labs",
        "posts",
        "videos",
        "certificates",
      ];
      const results = await Promise.all(
        collections.map((collection) =>
          loadPage(collection, { search: term, limit: 5 }).then(
            (page) => [collection, page.items] as const,
          ),
        ),
      );
      const blocks: Block[] = [];
      let matchedCategories = 0;
      for (const [collection, records] of results) {
        const label =
          collection === "certificates"
            ? "CERTIFICATIONS"
            : collection.toUpperCase();
        if (records.length) {
          matchedCategories += 1;
          blocks.push(text(label, "success"));
          const recordKind = collection as Exclude<PortfolioCollection, "certificates"> | "certificates";
          blocks.push({
            kind: "table",
            headers: ["ID", "Title"],
            rows: records.map((record) => [
              { label: recordId(record), href: recordHref(record, recordKind) },
              valueAsText(record.title),
            ]),
          });
        }
      }
      const skillMatches = skillGroups.flatMap((group) =>
        group.skills
          .filter((skill) => `${group.title} ${skill}`.toLowerCase().includes(term.toLowerCase()))
          .map((skill) => ({ category: group.title, skill })),
      );
      if (skillMatches.length) {
        matchedCategories += 1;
        blocks.push(text("SKILLS", "success"));
        blocks.push({
          kind: "table",
          headers: ["Category", "Skill"],
          rows: skillMatches.slice(0, 10).map(({ category, skill }) => [category, skill]),
        });
      }
      if (!matchedCategories) return textResult(`No public results found for "${term}".`, "info");
      blocks.push(text(`${matchedCategories} category group(s) matched.`, "info"));
      return { blocks };
    },
    [loadPage],
  );

  const statsBlocks = useCallback(
    async (selected?: string) => {
      const stats = await loadStats();
      const values = {
        projects: stats.projects,
        certifications: stats.certifications,
        labs: stats.labs,
        skills: skillGroups.reduce((total, group) => total + group.skills.length, 0),
        posts: stats.posts,
      };
      if (selected) {
        return textResult(`${selected}: ${values[selected as keyof typeof values]}`, "success");
      }
      return {
        blocks: [
          text("PORTFOLIO OVERVIEW", "success"),
          {
            kind: "table",
            headers: ["Collection", "Live count"],
            rows: [
              ["Projects", String(values.projects)],
              ["Security labs", String(values.labs)],
              ["Certifications", String(values.certifications)],
              ["Publications", String(values.posts)],
              ["Technical skills", String(values.skills)],
              ["Technical videos", String(stats.videos)],
            ],
          },
          text("Source: public portfolio API and configured profile skills.", "info"),
        ],
      } satisfies CommandResult;
    },
    [loadStats],
  );

  const listCollection = useCallback(
    async (
      collection: PortfolioCollection,
      options: Options,
    ): Promise<CommandResult> => {
      const selectedPage = positiveOption(options, "page");
      const limit = options.latest === true ? 5 : pageLimit;
      const search = stringOption(options, "search");
      const category = stringOption(options, "category");
      const issuer = stringOption(options, "issuer");
      const page = await loadPage(collection, {
        page: selectedPage,
        limit,
        search,
        category,
        issuer,
      });

      const heading = collection === "certificates" ? "PUBLISHED CERTIFICATIONS" : collection.toUpperCase();
      return {
        blocks: [
          text(heading, "success"),
          ...displayList(page.items, collection === "certificates" ? "certificates" : collection).blocks,
          text(`Page ${page.page}; ${page.total} public record(s) total.`, "info"),
        ],
      };
    },
    [loadPage],
  );

  const executeSingle = useCallback(
    async (raw: string): Promise<CommandResult> => {
      let tokens: string[];
      try {
        tokens = tokenize(raw);
      } catch {
        return textResult("Unable to parse command input.", "error");
      }
      if (!tokens.length) return { blocks: [] };
      const command = tokens[0].toLowerCase();
      const args = tokens.slice(1);
      let positional: string[];
      let options: Options;
      try {
        ({ positional, options } = parseOptions(args));
      } catch (error) {
        return textResult(error instanceof Error ? error.message : "Invalid command options.", "error");
      }
      if (commandNames.includes(command)) {
        try {
          validateOptions(command, options);
        } catch (error) {
          return textResult(error instanceof Error ? error.message : "Invalid command options.", "error");
        }
      }

      try {
        switch (command) {
          case "help":
            return {
              blocks: [
                text("AVAILABLE PORTFOLIO COMMANDS", "success"),
                text(commandNames.join("  ")),
                text("Use man COMMAND for details. Only allowlisted portfolio commands are accepted.", "info"),
              ],
            };
          case "man": {
            const name = positional[0]?.toLowerCase();
            if (!name) return textResult("Usage: man <command>", "warning");
            if (!commandNames.includes(name)) return textResult(`No manual entry for ${name}.`, "error");
            return textResult(manual[name] ?? `${name} — run '${name} --help' where supported.`, "info");
          }
          case "whoami":
            return textResult(
              [
                profile.name,
                profile.headline,
                  profile.bio.slice(0, 5000),
                `Location: ${profile.location}`,
                "Education: no academic qualifications are configured.",
                `Career focus: ${profile.headline}`,
              ].join("\n"),
              "success",
            );
          case "id":
            return textResult(
              `uid=${profile.handle} name="${profile.name}" role="${profile.headline}" location="${profile.location}"`,
              "info",
            );
          case "about":
            return textResult(profile.bio, "normal");
          case "profile": {
            if (options.full !== true) return textResult("Usage: profile --full", "warning");
            return {
              blocks: [
                text(`${profile.name} (${profile.handle})`, "success"),
                text(`Title: ${profile.headline}`),
                  text(`Summary: ${profile.bio.slice(0, 5000)}`),
                text(`Location: ${profile.location}`),
                text(`Interests: ${focusAreas.map((area) => area.label).join(", ")}`),
                text(`Focus areas: ${aboutBullets.join("; ")}`),
                text("Education: no academic qualifications are configured.", "warning"),
              ],
            };
          }
          case "education":
            return textResult(
              "No education records are configured in the current public portfolio data sources.",
              "warning",
            );
          case "location":
            return textResult(profile.location, "success");
          case "stats": {
            const selectedFlags = ["projects", "certifications", "labs", "skills", "posts"]
              .filter((name) => options[name] === true);
            if (selectedFlags.length > 1) {
              return textResult("Choose only one stats filter at a time.", "error");
            }
            return statsBlocks(selectedFlags[0]);
          }
          case "projects":
          case "labs":
          case "posts":
          case "blog":
          case "videos":
          case "certs": {
            const collectionName = command === "blog" ? "posts" : command;
            const collection = collectionNames[collectionName];
            if (options.help === true) return textResult(manual[collectionName] ?? manual[command], "info");
            if (options.count === true) {
              const stats = await loadStats();
              const countKey =
                collectionName === "certs" ? "certifications" : collectionName;
              return textResult(
                `${stats[countKey as keyof PortfolioStats]} ${collectionName} record(s).`,
                "success",
              );
            }
            if (command === "projects" && options.featured === true) {
              const page = await loadPage("projects", { limit: 100 });
              const featured = page.items.filter((record) => record.featured === true);
              return featured.length
                ? displayList(featured, "projects")
                : textResult("Featured-project metadata is not present in the project database schema.", "warning");
            }
            if (command === "labs" && options.active === true) {
              const page = await loadPage("labs", { limit: 100 });
              const active = page.items.filter((record) => record.status === "active");
              return active.length
                ? displayList(active, "labs")
                : textResult("Lab maintenance status is not stored in the current database schema.", "warning");
            }
            return listCollection(collection, options);
          }
          case "project":
          case "lab":
          case "post":
          case "cert": {
            const id = positional[0];
            if (!id) return textResult(`Usage: ${command} <id>`, "warning");
            const collection: PortfolioCollection =
              command === "project"
                ? "projects"
                : command === "lab"
                  ? "labs"
                  : command === "post"
                    ? "posts"
                    : "certificates";
            const record = await getPortfolioRecord<PortfolioRecord & Partial<Certificate>>(
              collection,
              id,
              activeRequestController.current?.signal,
            );
            setConnection("Connected");
            const blocks: Block[] = [
              text(valueAsText(record.title), "success"),
              text(`ID: ${recordId(record)}`),
            ];
            if (collection === "projects") {
              blocks.push(text(`Description: ${valueAsText(record.description)}`));
              blocks.push(text(`Technologies: ${stringArray(record.technologies).join(", ") || "Not provided"}`));
              blocks.push(text(`Category: ${valueAsText(record.category, "Not modeled")}`));
              blocks.push(text(`Status: ${valueAsText(record.status, "Not modeled")}`));
              blocks.push(text(`Date: ${dateLabel(record.date)}`));
              if (record.writeUp) blocks.push(text(`Key details: ${String(record.writeUp).slice(0, 5000)}`));
              blocks.push({ kind: "link", label: "Open project page", href: `/projects/${encodeURIComponent(id)}` });
              const projectLinks: Array<[string, unknown]> = [
                ["GitHub", record.githubLink],
                ["Live demo", record.liveLink],
                ["Screenshot", record.coverImage],
              ];
              for (const [label, rawUrl] of projectLinks) {
                const href = safeExternalHref(rawUrl);
                if (href) blocks.push({ kind: "link", label, href });
              }
            } else if (collection === "labs") {
              blocks.push(text(`Objective / documentation: ${valueAsText(record.writeUp ?? record.content)}`));
              blocks.push(text(`Environment: ${valueAsText(record.platform)}`));
              blocks.push(text(`Difficulty: ${valueAsText(record.difficulty)}`));
              blocks.push(text(`Tags: ${stringArray(record.tags).join(", ") || "Not provided"}`));
              blocks.push(text(`Date: ${dateLabel(record.date)}`));
              blocks.push({ kind: "link", label: "Lab documentation", href: `/labs/${encodeURIComponent(id)}` });
            } else if (collection === "posts") {
              blocks.push(text(`Published: ${dateLabel(record.date)}`));
              blocks.push(text(`Summary: ${valueAsText(record.excerpt)}`));
              blocks.push(text(`Tags: ${stringArray(record.tags).join(", ") || "Not provided"}`));
              blocks.push(text(`Reading time: ${typeof record.readTime === "number" ? `${record.readTime} min` : "Not provided"}`));
              const slug = typeof record.slug === "string" ? record.slug : id;
              blocks.push({ kind: "link", label: "Read publication", href: `/posts/${encodeURIComponent(slug)}` });
            } else {
              blocks.push(text(`Issuer: ${record.issuer}`));
              blocks.push(text(`Issue date: ${dateLabel(record.issueDate)}`));
              blocks.push(text(`Expiry: ${record.doesNotExpire ? "Does not expire" : dateLabel(record.expiryDate)}`));
              blocks.push(text(`Credential ID: ${valueAsText(record.credentialId, "Not public")}`));
              blocks.push(text(`Verification status: ${record.verificationStatus}`));
              blocks.push(text(`Skills: ${record.skills?.join(", ") || "Not provided"}`));
              blocks.push({ kind: "link", label: "Certificate details", href: `/certifications/${encodeURIComponent(id)}` });
              const credentialHref = safeHttpsHref(record.credentialUrl);
              const fileHref = safeHttpsHref(record.certificateFileUrl);
              if (credentialHref) blocks.push({ kind: "link", label: "Verify credential", href: credentialHref });
              if (fileHref) blocks.push({ kind: "link", label: "View certificate", href: fileHref });
            }
            return { blocks };
          }
          case "skills": {
            if (options.tools === true) {
              return { blocks: [text("CONFIGURED TOOLS", "success"), text(tools.join(" · "))] };
            }
            const category = stringOption(options, "category");
            const groups = category
              ? skillGroups.filter((group) =>
                  `${group.title} ${group.skills.join(" ")}`.toLowerCase().includes(category.toLowerCase()),
                )
              : skillGroups;
            if (!groups.length) return textResult(`No configured skills match category "${category}".`, "info");
            return {
              blocks: groups.flatMap((group) => [
                text(group.title, "success"),
                text(group.skills.join(" · ")),
              ]),
            };
          }
          case "experience":
            if (options.timeline === true) {
              return textResult(
                [
                  "CONFIGURED PORTFOLIO MILESTONES (not employment records)",
                  ...TIMELINE.map(({ year, event }) => `${year}: ${event}`),
                ].join("\n"),
                "info",
              );
            }
            return textResult(
              "No structured employment, internship, research, or engagement records are configured. No employment history is inferred from portfolio milestones.",
              "warning",
            );
          case "contact":
          case "socials": {
            const links: Block[] = [
              text("PUBLIC CONTACT CHANNELS", "success"),
              text(`Email: ${profile.email}`),
            ];
            for (const [label, href] of [
              ["GitHub", profile.github],
              ["LinkedIn", profile.linkedin],
            ]) {
              const safeHref = safeExternalHref(href);
              if (safeHref) links.push({ kind: "link", label, href: safeHref });
            }
            links.push({ kind: "link", label: "Contact form", href: "/contact" });
            return { blocks: links };
          }
          case "github": {
            const href = safeExternalHref(profile.github);
            const blocks: Block[] = [
              text(`GitHub profile: ${profile.github}`, "info"),
              text("Live repository statistics are not connected to this portfolio.", "warning"),
            ];
            if (href) blocks.push({ kind: "link", label: "Open GitHub profile", href });
            return { blocks };
          }
          case "resume": {
            const resumeUrl = process.env.NEXT_PUBLIC_RESUME_URL;
            const href = safeExternalHref(resumeUrl);
            return href
              ? { blocks: [text("Configured résumé download:", "success"), { kind: "link", label: "Download résumé", href }] }
              : textResult("No public résumé URL is configured.", "warning");
          }
          case "date":
            return textResult((clock ?? new Date()).toLocaleString(), "info");
          case "uptime": {
            const seconds = Math.floor((Date.now() - startedAt.current) / 1000);
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            return textResult(`Terminal session uptime: ${hours}h ${minutes}m ${seconds % 60}s`, "info");
          }
          case "echo":
            return textResult(positional.join(" "));
          case "hostname":
            return textResult(`${profile.handle}.portfolio`, "info");
          case "uname":
            return args.join(" ") === "-a"
              ? textResult("Portfolio Terminal 1.0.0; virtual environment; shell execution disabled.", "info")
              : textResult("Usage: uname -a", "warning");
          case "pwd":
            return textResult(cwd === "~" ? "/home/webbo" : `/home/webbo/${cwd.slice(2)}`, "info");
          case "ls":
            return {
              blocks: [
                text(`Directory: ${cwd}`, "success"),
                text(cwd === "~" ? virtualSections.join("   ") : `index.md   README.md   ${cwd}.json`),
              ],
            };
          case "cd": {
            const target = positional[0];
            if (!target) return textResult("Usage: cd SECTION|..", "warning");
            if (target === ".." || target === "~") {
              setCwd("~");
              return textResult("Changed virtual directory to ~", "success");
            }
            const normalized = target.replace(/^\.\/|\/$/g, "").toLowerCase();
            if (!virtualSections.includes(normalized)) {
              return textResult(`No such portfolio section: ${target}`, "error");
            }
            setCwd(`~/${normalized}`);
            return textResult(`Changed virtual directory to ~/${normalized}`, "success");
          }
          case "cat": {
            const file = positional[0]?.toLowerCase();
            if (file === "about.md") return textResult(profile.bio);
            if (file === "profile.md") return textResult(`${profile.name}\n${profile.headline}\n${profile.location}`);
            if (file === "skills.md") return textResult(skillGroups.map((group) => `${group.title}: ${group.skills.join(", ")}`).join("\n"));
            if (file === "contact.md") return textResult(`Email: ${profile.email}\nGitHub: ${profile.github}\nLinkedIn: ${profile.linkedin}`);
            return textResult("Readable virtual files: about.md, profile.md, skills.md, contact.md", "warning");
          }
          case "history":
            return commands.length
              ? textResult(commands.map((item, index) => `${index + 1}  ${item}`).join("\n"), "info")
              : textResult("No commands in this session history.", "info");
          case "clear":
            return { blocks: [] };
          case "version":
            return textResult(`Portfolio Terminal v${terminalVersion}`, "info");
          case "exit":
            setVisible(false);
            setMaximized(false);
            return textResult("Terminal closed. Use Open Terminal to return.", "info");
          case "sudo":
            return textResult("Administrative access is not available through the public portfolio terminal.", "warning");
          case "search":
          case "find": {
            const term = positional.join(" ").trim();
            if (!term) return textResult(`Usage: ${command} <term>`, "warning");
            if (term.length > 100) return textResult("Search terms must be 100 characters or fewer.", "error");
            return doSearch(term);
          }
          case "tree": {
            const stats = await loadStats();
            return textResult(
              [
                "portfolio/",
                `├── projects/ (${stats.projects})`,
                `├── labs/ (${stats.labs})`,
                `├── posts/ (${stats.posts})`,
                `├── videos/ (${stats.videos})`,
                `├── certifications/ (${stats.certifications})`,
                `├── skills/ (${skillGroups.reduce((sum, group) => sum + group.skills.length, 0)} configured)`,
                "└── contact/",
              ].join("\n"),
              "info",
            );
          }
          case "neofetch": {
            const stats = await loadStats();
            return {
              blocks: [
                text("  _       _      WEBBO FELIX", "success"),
                text(" | | ___ | |__   Cybersecurity portfolio"),
                text(" | |/ _ \\| '_ \\  " + profile.location),
                text(" | | (_) | |_) | " + profile.headline),
                text(" |_|\\___/|_.__/  Portfolio terminal v" + terminalVersion),
                text(`Projects ${stats.projects} · Labs ${stats.labs} · Certifications ${stats.certifications} · Posts ${stats.posts} · Videos ${stats.videos}`, "info"),
              ],
            };
          }
          case "top": {
            const [stats, projects, posts, labs, videos, certificates] = await Promise.all([
              loadStats(),
              loadPage("projects", { limit: 3 }),
              loadPage("posts", { limit: 3 }),
              loadPage("labs", { limit: 3 }),
              loadPage("videos", { limit: 3 }),
              loadPage("certificates", { limit: 3 }),
            ]);
            const recent = [
              ...projects.items.map((record) => ({ record, section: "Project" })),
              ...posts.items.map((record) => ({ record, section: "Post" })),
              ...labs.items.map((record) => ({ record, section: "Lab" })),
              ...videos.items.map((record) => ({ record, section: "Video" })),
              ...certificates.items.map((record) => ({ record, section: "Certificate" })),
            ]
              .sort((left, right) => {
                const leftDate = new Date(String(left.record.date ?? "")).getTime() || 0;
                const rightDate = new Date(String(right.record.date ?? "")).getTime() || 0;
                return rightDate - leftDate;
              })
              .slice(0, 5);
            return {
              blocks: [
                text(`Public content: ${stats.projects} projects · ${stats.labs} labs · ${stats.posts} posts · ${stats.certifications} certifications`, "success"),
                text("Recent portfolio entries", "info"),
                ...recent.map(({ record, section }) => text(`${section}: ${valueAsText(record.title)} (${parseRecordDate(record)})`)),
              ],
            };
          }
          case "export": {
            if (options.json !== true) return textResult("Usage: export --json", "warning");
            const [projects, labs, posts, videos, certificates, stats] = await Promise.all([
              loadPage("projects", { limit: 10 }),
              loadPage("labs", { limit: 10 }),
              loadPage("posts", { limit: 10 }),
              loadPage("videos", { limit: 10 }),
              loadPage("certificates", { limit: 10 }),
              loadStats(),
            ]);
            const payload = {
              profile: {
                name: profile.name,
                handle: profile.handle,
                headline: profile.headline,
                bio: profile.bio,
                location: profile.location,
                email: profile.email,
                github: profile.github,
                linkedin: profile.linkedin,
              },
              stats,
              skills: skillGroups,
              collections: {
                projects: projects.items.map((record) => exportRecord(record, "projects")),
                labs: labs.items.map((record) => exportRecord(record, "labs")),
                posts: posts.items.map((record) => exportRecord(record, "posts")),
                videos: videos.items.map((record) => exportRecord(record, "videos")),
                certifications: certificates.items.map((record) => exportRecord(record, "certificates")),
              },
              note: "Each collection is limited to the first 10 public records.",
            };
            return { blocks: [{ kind: "json", text: JSON.stringify(payload, null, 2) }] };
          }
          case "ping": {
            if (positional[0] !== "portfolio" || positional.length !== 1) {
              return textResult("Usage: ping portfolio", "warning");
            }
            const health = await getPortfolioHealth(activeRequestController.current?.signal);
            setConnection(health.status === "ok" ? "Connected" : "Unavailable");
            return health.status === "ok"
              ? textResult(`Portfolio API and database responded: ${health.database}.`, "success")
              : textResult(`Portfolio health check failed: ${health.database}.`, "error");
          }
          default: {
            const matches = closestCommand(command);
            const suggestion = matches.length
              ? `\nDid you mean:\n${matches.map((match) => `  ${match}`).join("\n")}`
              : "";
            return {
              ok: false,
              blocks: [
                text(`Command not found: ${command}${suggestion}\nType 'help' for available commands.`, "error"),
              ],
            };
          }
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "The command could not be completed.";
        if (error instanceof PortfolioApiError && error.message === "Command cancelled.") {
          return { ok: false, blocks: [text(message, "warning")] };
        }
        setConnection(error instanceof PortfolioApiError && error.status && error.status < 500 ? "Connected" : "Unavailable");
        return { ok: false, blocks: [text(message, "error")] };
      }
    },
    [clock, commands, cwd, doSearch, loadPage, loadStats, statsBlocks],
  );

  const runInput = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      if (trimmed.length > maxCommandLength) {
        setEntries((current) => [
          ...current,
          { command: trimmed.slice(0, maxCommandLength), ok: false, blocks: [text(`Command exceeds ${maxCommandLength} characters.`, "error")] },
        ]);
        return;
      }

      let chain: ChainPart[];
      try {
        chain = parseChain(trimmed);
      } catch (error) {
        setEntries((current) => [
          ...current,
          {
            command: trimmed,
            ok: false,
            blocks: [text(error instanceof Error ? error.message : "Invalid command chain.", "error")],
          },
        ]);
        return;
      }
      if (!chain.length) return;

      setBusy(true);
      const requestController = new AbortController();
      activeRequestController.current = requestController;
      setCommands((current) => [...current, ...chain.map((part) => part.command)].slice(-100));
      historyIndex.current = commands.length + chain.length;

      try {
        for (let index = 0; index < chain.length; index += 1) {
          const part = chain[index];
          const isClear = part.command.toLowerCase() === "clear";
          const result = await executeSingle(part.command);
          if (isClear) {
            setEntries([]);
          } else if (result.blocks.length) {
            setEntries((current) => [
              ...current,
              {
                command: part.command,
                blocks: result.blocks,
                ok: result.ok !== false,
              },
            ]);
          }
          if (requestController.signal.aborted) break;
          if (result.ok === false && part.nextOperator === "&&") break;
        }
      } finally {
        if (activeRequestController.current === requestController) {
          activeRequestController.current = null;
        }
        setBusy(false);
      }
    },
    [commands.length, executeSingle],
  );

  const completeInput = useCallback(async () => {
    try {
    const trimmed = input.trimStart();
    const tokens = trimmed.split(/\s+/);
    const currentToken = tokens.at(-1) ?? "";
    let candidates: string[] = [];

    if (tokens.length === 1) {
      candidates = commandNames.filter((name) => name.startsWith(currentToken.toLowerCase()));
    } else if (/^(project|lab|post|cert)$/.test(tokens[0].toLowerCase())) {
      const collection: PortfolioCollection =
        tokens[0].toLowerCase() === "project"
          ? "projects"
          : tokens[0].toLowerCase() === "lab"
            ? "labs"
            : tokens[0].toLowerCase() === "post"
              ? "posts"
              : "certificates";
      const page = await loadPage(collection, {
        limit: 100,
        search: currentToken || undefined,
      });
      candidates = page.items.map(recordId).filter(Boolean).filter((id) => id.startsWith(currentToken));
    } else if (tokens.at(-2) === "--category") {
      const collectionName = tokens[0].toLowerCase();
      const collection = collectionNames[collectionName];
      if (collection) {
        const facets = await getPortfolioFacets(collection);
        candidates = facets.categories
          .filter((value) => value.toLowerCase().startsWith(currentToken.toLowerCase()));
      } else {
        candidates = skillGroups
          .map((group) => group.title)
          .filter((value) => value.toLowerCase().startsWith(currentToken.toLowerCase()));
      }
    } else if (tokens.at(-2) === "--issuer") {
      const facets = await getPortfolioFacets("certificates");
      candidates = (facets.issuers ?? [])
        .filter((issuer) => issuer.toLowerCase().startsWith(currentToken.toLowerCase()));
    }

    if (candidates.length === 1) {
      setInput(`${trimmed.slice(0, trimmed.length - currentToken.length)}${candidates[0]} `);
      setSuggestions([]);
    } else {
      setSuggestions(candidates.slice(0, 8));
    }
    } catch (error) {
      setConnection(error instanceof PortfolioApiError && error.status && error.status < 500 ? "Connected" : "Unavailable");
      setSuggestions([]);
      setEntries((current) => [
        ...current,
        {
          command: "Tab",
          ok: false,
          blocks: [text(error instanceof Error ? `Autocomplete failed: ${error.message}` : "Autocomplete failed.", "error")],
        },
      ]);
    }
  }, [input, loadPage]);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (busy && !(event.ctrlKey && event.key.toLowerCase() === "c")) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setEntries([]);
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === "c") {
      event.preventDefault();
      activeRequestController.current?.abort();
      setInput("");
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const targetIndex = Math.max(0, historyIndex.current - 1);
      historyIndex.current = targetIndex;
      setInput(commands[targetIndex] ?? "");
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const targetIndex = Math.min(commands.length, historyIndex.current + 1);
      historyIndex.current = targetIndex;
      setInput(commands[targetIndex] ?? "");
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      void completeInput();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const command = input;
      setInput("");
      setSuggestions([]);
      void runInput(command);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const command = input;
    setInput("");
    setSuggestions([]);
    void runInput(command);
  };

  const visibleSuggestions = useMemo(() => {
    if (input.includes(" ")) return suggestions;
    const prefix = input.toLowerCase();
    return commandNames.filter((name) => name.startsWith(prefix)).slice(0, 6);
  }, [input, suggestions]);

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => {
          setVisible(true);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className="rounded border border-cyber-green/40 px-4 py-2 font-mono text-xs text-cyber-green hover:bg-cyber-green/10"
      >
        Open Terminal
      </button>
    );
  }

  return (
    <section
      aria-label="Interactive portfolio terminal"
      className={`overflow-hidden rounded-lg border border-cyber-green/30 bg-[#080D13] font-mono text-xs shadow-[0_0_30px_rgba(0,255,157,0.08)] ${
        maximized ? "fixed inset-3 z-[100] flex flex-col" : ""
      }`}
    >
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d151c] px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
          </div>
          <h2 className="truncate font-semibold tracking-wide text-gray-200">
            Portfolio Terminal
          </h2>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-gray-400">
          <span className="hidden sm:inline">
            {clock?.toLocaleString() ?? "--"}
          </span>
          <span className="hidden md:inline">cwd: {cwd}</span>
          <span
            className={
              connection === "Connected"
                ? "text-cyber-green"
                : connection === "Unavailable"
                  ? "text-red-400"
                  : "text-gray-500"
            }
            aria-live="polite"
          >
            ● {connection}
          </span>
          <button
            type="button"
            onClick={() => setMinimized((value) => !value)}
            aria-label={minimized ? "Restore terminal" : "Minimize terminal"}
            className="rounded px-1.5 py-1 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            {minimized ? "▢" : "−"}
          </button>
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            aria-label={maximized ? "Restore terminal size" : "Maximize terminal"}
            className="rounded px-1.5 py-1 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            {maximized ? "❐" : "□"}
          </button>
          <button
            type="button"
            onClick={() => {
              setVisible(false);
              setMaximized(false);
            }}
            aria-label="Close terminal"
            className="rounded px-1.5 py-1 text-gray-400 hover:bg-red-500/20 hover:text-red-300"
          >
            ×
          </button>
        </div>
      </header>

      {!minimized && (
        <>
          <div
            ref={outputRef}
            className={`grid-scroll space-y-3 px-3 py-4 text-[11px] leading-5 sm:px-5 sm:text-xs ${
              maximized ? "min-h-0 flex-1" : "h-[22rem]"
            }`}
            aria-live="polite"
            aria-relevant="additions text"
          >
            <div className="space-y-1 text-gray-400">
              <p className="text-cyber-green">Welcome to {profile.name}&apos;s Portfolio Terminal.</p>
              <p>{profile.headline}</p>
              <p>Type &apos;help&apos; to explore commands. This terminal is a read-only portfolio interface, not a system shell.</p>
            </div>
            {entries.map((entry, index) => (
              <div key={`${index}-${entry.command}`} className="portfolio-terminal-entry space-y-1.5">
                <p className="break-all text-cyber-cyan">
                  <span className="text-cyber-green">webbo@portfolio:{cwd}$</span> {entry.command}
                </p>
                {entry.blocks.map((block, blockIndex) => {
                  if (block.kind === "text") {
                    const toneClass =
                      block.tone === "success"
                        ? "text-cyber-green"
                        : block.tone === "info"
                          ? "text-cyan-300"
                          : block.tone === "warning"
                            ? "text-amber-300"
                            : block.tone === "error"
                              ? "text-red-300"
                              : "text-gray-300";
                    return (
                      <pre
                        key={blockIndex}
                        className={`whitespace-pre-wrap break-words font-mono ${toneClass}`}
                      >
                        {block.text}
                      </pre>
                    );
                  }
                  if (block.kind === "json") {
                    return (
                      <pre
                        key={blockIndex}
                        className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded border border-white/10 bg-black/40 p-3 text-[10px] text-cyan-100"
                      >
                        {block.text}
                      </pre>
                    );
                  }
                  if (block.kind === "link") {
                    const isExternal = /^https?:\/\//i.test(block.href);
                    return (
                      <p key={blockIndex}>
                        <a
                          href={block.href}
                          target={isExternal ? "_blank" : undefined}
                          rel={isExternal ? "noopener noreferrer" : undefined}
                          className="break-all text-cyan-300 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyber-green"
                        >
                          {block.label} ↗
                        </a>
                      </p>
                    );
                  }
                  return (
                    <div
                      key={blockIndex}
                      className="overflow-x-auto rounded border border-white/10"
                      role="region"
                      aria-label="Terminal results table"
                      tabIndex={0}
                    >
                      <table className="min-w-full border-collapse text-left">
                        <thead className="bg-white/5 text-cyan-200">
                          <tr>
                            {block.headers.map((header) => (
                              <th key={header} className="whitespace-nowrap px-2 py-1.5 font-semibold">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {block.rows.map((row, rowIndex) => (
                            <tr key={rowIndex} className="border-t border-white/5 text-gray-300">
                              {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="max-w-72 px-2 py-1.5 align-top">
                                  {typeof cell === "string" ? (
                                    <span className="break-all">{cell}</span>
                                  ) : (
                                    <a
                                      href={cell.href}
                                      target={cell.href.startsWith("http") ? "_blank" : undefined}
                                      rel={cell.href.startsWith("http") ? "noopener noreferrer" : undefined}
                                      className="text-cyan-300 underline"
                                    >
                                      {cell.label}
                                    </a>
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            ))}
            {busy && <p className="text-amber-200">Fetching public portfolio data…</p>}
          </div>

          <form onSubmit={onSubmit} className="relative border-t border-white/10 bg-black/30 px-3 py-3 sm:px-5">
            <label htmlFor="portfolio-terminal-input" className="sr-only">
              Enter a portfolio terminal command
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-[10px] text-cyber-green sm:text-xs">
                webbo@portfolio:{cwd}$
              </span>
              <input
                ref={inputRef}
                id="portfolio-terminal-input"
                value={input}
                onChange={(event) => {
                  setInput(event.target.value.slice(0, maxCommandLength + 1));
                  setSuggestions([]);
                }}
                onKeyDown={handleKeyDown}
                className="min-w-0 flex-1 bg-transparent text-gray-100 caret-cyber-green outline-none placeholder:text-gray-600"
                placeholder="type a command..."
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                maxLength={maxCommandLength + 1}
              />
              <span className="portfolio-terminal-cursor text-cyber-green" aria-hidden="true" />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="rounded border border-cyber-green/30 px-2 py-1 text-[10px] text-cyber-green hover:bg-cyber-green/10 disabled:cursor-not-allowed disabled:opacity-40 sm:hidden"
              >
                Run
              </button>
            </div>
            {visibleSuggestions.length > 0 && input.length > 0 && (
              <div
                className="absolute bottom-full left-3 right-3 z-10 flex flex-wrap gap-1 rounded-t border border-white/10 bg-[#0d151c] p-2 sm:left-5 sm:right-5"
                role="listbox"
                aria-label="Command suggestions"
              >
                {visibleSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setInput(`${suggestion} `);
                      setSuggestions([]);
                      inputRef.current?.focus();
                    }}
                    className="rounded bg-white/5 px-2 py-1 text-[10px] text-gray-300 hover:bg-cyber-green/10 hover:text-cyber-green"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </form>
          <footer className="flex flex-wrap justify-between gap-2 border-t border-white/5 px-3 py-2 text-[9px] text-gray-500 sm:px-5">
            <span>Virtual shell · no OS commands executed · Ctrl+L clears · Tab completes</span>
            <span>{clock?.toLocaleTimeString() ?? "--:--:--"}</span>
          </footer>
        </>
      )}
    </section>
  );
}
