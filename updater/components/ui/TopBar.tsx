"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  Command,
  Menu,
  LogOut,
  Settings,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useStats } from "@/components/providers/StatsProvider";
import api, { listAll } from "@/lib/api";

const labels: Record<string, string> = {
  "": "Dashboard",
  documents: "Documents",
  posts: "Posts",
  labs: "Labs",
  projects: "Projects",
  videos: "Videos",
  contacts: "Messages",
  analytics: "Analytics",
  new: "Create",
};

interface SearchResult {
  id: string;
  title: string;
  type: string;
  href: string;
}

interface TopBarProps {
  onMenuClick: () => void;
  onToggleSidebar: () => void;
  sidebarCollapsed: boolean;
}

export function TopBar({
  onMenuClick,
  onToggleSidebar,
  sidebarCollapsed,
}: TopBarProps) {
  const pathname = usePathname();
  const { error, unreadContacts } = useStats();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [health, setHealth] = useState<"checking" | "online" | "offline">("checking");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [administratorName, setAdministratorName] = useState("");
  const [accountUnavailable, setAccountUnavailable] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const unread = unreadContacts;
  const segments = pathname.split("/").filter(Boolean);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/health", { cache: "no-store" })
      .then((response) => {
        if (active) setHealth(response.ok ? "online" : "offline");
      })
      .catch(() => {
        if (active) setHealth("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/auth/me")
      .then(({ data }) => {
        if (active && typeof data.fullName === "string") {
          setAdministratorName(data.fullName);
        }
      })
      .catch(() => {
        if (active) setAccountUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const signOut = async () => {
    setLogoutError(false);
    try {
      await api.post("/auth/logout");
      window.location.assign("/login");
    } catch {
      setLogoutError(true);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      if (query.trim().length < 2) {
        setResults([]);
        setSearchError(false);
        return;
      }
      setSearchLoading(true);
      setSearchError(false);
      try {
        const collections = [
          { path: "/posts", type: "Post" },
          { path: "/labs", type: "Lab" },
          { path: "/projects", type: "Project" },
          { path: "/videos", type: "Video" },
        ] as const;
        const responses = await Promise.all(
          collections.map(({ path }) => listAll(path)),
        );
        if (!active) return;
        const normalized = responses.flatMap((response, index) => {
          const collection = collections[index];
          return response.data.flatMap((item: Record<string, unknown>) => {
            const id =
              typeof item.$id === "string"
                ? item.$id
                : typeof item.id === "string"
                  ? item.id
                  : "";
            const title = typeof item.title === "string" ? item.title : "";
            return id && title
              ? [{
                  id,
                  title,
                  type: collection.type,
                  href: `${collection.path}/${id}`,
                }]
              : [];
          });
        });
        const term = query.trim().toLocaleLowerCase();
        setResults(
          normalized
            .filter((item) => item.title.toLocaleLowerCase().includes(term))
            .slice(0, 6),
        );
      } catch {
        if (active) setSearchError(true);
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const updateCurrentDate = () => {
      setCurrentDate(new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(new Date()));
    };
    const initialTimer = window.setTimeout(updateCurrentDate, 0);
    const timer = window.setInterval(updateCurrentDate, 60_000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
    };
  }, []);

  const crumbs = segments.length
    ? segments.map((seg, i) => ({
        label:
          labels[seg] ||
          (["posts", "labs", "projects", "videos"].includes(segments[i - 1])
            ? "Edit item"
            : seg),
        href: "/" + segments.slice(0, i + 1).join("/"),
        last: i === segments.length - 1,
      }))
    : [{ label: "Dashboard", href: "/", last: true }];

  return (
    <header className="topbar sticky top-0 z-30 -mx-4 mb-7 border-b border-white/[0.07] px-4 sm:-mx-6 sm:px-6 lg:-mx-5 lg:px-5">
      <div className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 lg:gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="icon-button inline-flex lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <button
            type="button"
            onClick={onToggleSidebar}
            className="icon-button hidden lg:inline-flex"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
          <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1 text-xs sm:flex">
            <Link
              href="/"
              className="shrink-0 text-slate-500 transition hover:text-slate-200"
            >
              Workspace
            </Link>
            {crumbs.map((crumb) => (
              <span
                key={crumb.href}
                className="flex min-w-0 items-center gap-1"
              >
                <ChevronRight size={13} className="shrink-0 text-slate-700" />
                {crumb.last ? (
                  <span className="truncate font-medium text-slate-200">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="truncate text-slate-500 hover:text-slate-300"
                  >
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>
          <div className="global-search relative ml-auto w-full max-w-[410px] sm:ml-3">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 120)}
              placeholder="Search portfolio content..."
              aria-label="Search all portfolio content"
              className="control-input h-10 w-full pl-10 pr-16 text-xs"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.035] px-1.5 py-1 text-[10px] text-slate-500">
              <Command size={11} /> K
            </span>
            {searchOpen && query.trim().length >= 2 && (
              <div className="search-popover absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-xl border border-white/10 bg-[#0b1422] p-1.5 shadow-2xl shadow-black/50">
                {searchLoading ? (
                  <p className="px-3 py-4 text-xs text-slate-500">Searching your content…</p>
                ) : searchError ? (
                  <p className="px-3 py-4 text-xs text-rose-300">Search is unavailable. Check the API connection.</p>
                ) : results.length ? (
                  results.map((result) => (
                    <Link
                      key={`${result.type}-${result.id}`}
                      href={result.href}
                      onClick={() => {
                        setQuery("");
                        setSearchOpen(false);
                      }}
                      className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition hover:bg-white/[0.06]"
                    >
                      <span className="truncate text-slate-200">{result.title}</span>
                      <span className="shrink-0 text-[10px] uppercase tracking-wider text-slate-500">{result.type}</span>
                    </Link>
                  ))
                ) : (
                  <p className="px-3 py-4 text-xs text-slate-500">No matching content found.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-[11px] text-slate-500 xl:block">{currentDate}</span>
          <span
            className="max-w-20 truncate text-[11px] text-slate-300 sm:max-w-36 sm:text-xs"
            title={accountUnavailable ? "Administrator account unavailable" : administratorName}
          >
            {accountUnavailable ? "Account unavailable" : administratorName}
          </span>
          <Link
            href="/account"
            className="icon-button inline-flex"
            aria-label="Account settings"
            title="Account settings"
          >
            <Settings size={16} />
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="icon-button inline-flex"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={16} />
          </button>
          {logoutError && (
            <span role="alert" className="text-xs text-rose-300">
              Logout failed. Try again.
            </span>
          )}
          <div className={`connection-pill ${health === "offline" ? "is-offline" : health === "checking" ? "is-unknown" : error ? "is-degraded" : "is-online"}`}>
            {health === "offline" ? <WifiOff size={12} /> : <Wifi size={12} />}
            <span>{health === "checking" ? "Checking" : health === "offline" ? "API offline" : error ? "DB degraded" : "API online"}</span>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((value) => !value);
                setSearchOpen(false);
              }}
              className="icon-button relative inline-flex"
              aria-label={`Notifications${unread ? `, ${unread} unread messages` : ""}`}
              aria-expanded={notificationsOpen}
            >
              <Bell size={17} />
              {!!unread && <span className="notification-dot">{unread > 9 ? "9+" : unread}</span>}
            </button>
            {notificationsOpen && (
              <div className="notification-popover absolute right-0 top-[calc(100%+10px)] z-50 w-[min(90vw,320px)] rounded-xl border border-white/10 bg-[#0b1422] p-4 shadow-2xl shadow-black/50">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">Inbox alerts</p>
                  <button type="button" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)} className="text-slate-500 hover:text-white"><X size={15} /></button>
                </div>
                {unread === null ? (
                  <p className="mt-3 text-xs text-slate-500">Unread message status is unavailable.</p>
                ) : unread ? (
                  <p className="mt-3 text-xs leading-5 text-slate-400">{unread} unread message{unread === 1 ? "" : "s"} need your attention.</p>
                ) : (
                  <p className="mt-3 text-xs text-slate-500">You’re all caught up.</p>
                )}
                <Link href="/contacts" onClick={() => setNotificationsOpen(false)} className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs font-medium text-cyan-300 hover:text-cyan-200">
                  Open messages <ChevronRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
