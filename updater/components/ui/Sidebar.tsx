"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  FlaskConical,
  FolderKanban,
  Video,
  Files,
  Mail,
  X,
  ChevronLeft,
  ChevronRight,
  ChartNoAxesCombined,
  Award,
  BookOpen,
} from "lucide-react";
import { useStats } from "@/components/providers/StatsProvider";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, countKey: null },
  {
    href: "/posts",
    label: "Posts",
    icon: FileText,
    countKey: "posts" as const,
  },
  {
    href: "/labs",
    label: "Labs",
    icon: FlaskConical,
    countKey: "labs" as const,
  },
  {
    href: "/projects",
    label: "Projects",
    icon: FolderKanban,
    countKey: "projects" as const,
  },
  {
    href: "/videos",
    label: "Videos",
    icon: Video,
    countKey: "videos" as const,
  },
  {
    href: "/certifications",
    label: "Certifications",
    icon: Award,
    countKey: null,
  },
  {
    href: "/cheatsheets",
    label: "Cheatsheets",
    icon: BookOpen,
    countKey: null,
  },
  {
    href: "/documents",
    label: "Documents",
    icon: Files,
    countKey: null,
  },
  {
    href: "/contacts",
    label: "Messages",
    icon: Mail,
    countKey: null,
    showUnread: true,
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: ChartNoAxesCombined,
    countKey: null,
  },
];

interface SidebarProps {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapsed: () => void;
}

export function Sidebar({
  open,
  collapsed,
  onClose,
  onToggleCollapsed,
}: SidebarProps) {
  const pathname = usePathname();
  const { stats, loading, unreadContacts } = useStats();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`app-sidebar fixed left-0 top-0 z-40 flex h-dvh flex-col border-r border-white/10 bg-[#07101e]/95 shadow-2xl shadow-black/30 backdrop-blur-xl transition-all duration-300 lg:translate-x-0 ${
          collapsed ? "w-[78px]" : "w-64 lg:w-40"
        } ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div
          className={`flex min-h-[76px] items-center border-b border-white/[0.07] ${
            collapsed
              ? "justify-center px-3"
              : "justify-between px-5 lg:px-2"
          }`}
        >
          <div className={`flex min-w-0 items-center ${collapsed ? "" : "gap-3"}`}>
            <Link
              href="/"
              onClick={onClose}
              className="flex min-w-0 items-center gap-3"
              aria-label={collapsed ? "Portfolio dashboard" : undefined}
            >
              <Image
                src="/icon.svg"
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 shrink-0 rounded-xl"
              />
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold tracking-tight text-white">
                    Priv<span className="text-cyan-300">Portfolio</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    CONTENT WORKSPACE
                  </p>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="ml-auto rounded-lg p-1.5 text-gray-500 hover:bg-white/5 hover:text-white lg:hidden"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {!collapsed && (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
              Workspace
            </p>
          )}
          {navItems.map(({ href, label, icon: Icon, countKey, showUnread }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            const count = showUnread
              ? unreadContacts
              : countKey
                ? stats[countKey]
                : null;
            const showCount = showUnread
              ? unreadContacts !== null && unreadContacts > 0
              : Boolean(countKey && !loading);

            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={`sidebar-link group flex min-h-11 items-center rounded-xl text-[13px] font-medium transition-all ${
                  collapsed
                    ? "justify-center px-2"
                    : "justify-between px-3"
                } ${
                  active
                    ? "is-active bg-cyan-400/[0.11] text-cyan-200"
                    : "text-slate-400 hover:bg-white/[0.045] hover:text-slate-100"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon size={18} />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>
                {showCount && !collapsed && (
                  <span
                    className={`min-w-[1.35rem] rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold ${
                      active
                        ? "bg-cyan-300/15 text-cyan-100"
                        : "bg-white/[0.06] text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.07] p-3">
          {!collapsed ? (
            <div className="sidebar-status rounded-xl px-3 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                <span className="status-dot bg-emerald-400" />
                Workspace active
              </div>
              <p className="mt-2 text-[10px] text-slate-500">v1.0 · Turso + Cloudinary</p>
            </div>
          ) : (
            <div className="flex justify-center py-3" title="Workspace active">
              <span className="status-dot bg-emerald-400" />
            </div>
          )}
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="mt-2 hidden min-h-10 w-full items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.05] hover:text-white lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
      </aside>
    </>
  );
}
