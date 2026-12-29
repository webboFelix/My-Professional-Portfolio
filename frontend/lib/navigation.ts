import {
  Activity,
  Award,
  BookOpen,
  FileText,
  FlaskConical,
  FolderKanban,
  Home,
  LayoutDashboard,
  Mail,
  UserRound,
  Video,
  type LucideIcon,
} from "lucide-react";

export interface PortfolioNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const portfolioNavigation: PortfolioNavItem[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/about", label: "About", icon: UserRound },
  { href: "/dashboard", label: "SOC Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/labs", label: "Labs", icon: FlaskConical },
  { href: "/posts", label: "Posts", icon: FileText },
  { href: "/videos", label: "Videos", icon: Video },
  { href: "/cheatsheets", label: "Cheatsheets", icon: BookOpen },
  { href: "/certifications", label: "Certifications", icon: Award },
  { href: "/logs", label: "Live Logs", icon: Activity },
  { href: "/contact", label: "Contact", icon: Mail },
];
