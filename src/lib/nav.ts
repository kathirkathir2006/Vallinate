import {
  LayoutDashboard,
  Bot,
  Brain,
  Library,
  Sparkles,
  Network,
  Scale,
  FlaskConical,
  ListTodo,
  FileText,
  Users,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const APP_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/assistant", label: "AI Research Assistant", icon: Bot },
  { href: "/memory", label: "Project Memory", icon: Brain },
  { href: "/library", label: "Research Library", icon: Library },
  { href: "/prompts", label: "Prompt Studio", icon: Sparkles },
  { href: "/architecture", label: "Architecture", icon: Network },
  { href: "/decisions", label: "Decision Register", icon: Scale },
  { href: "/experiments", label: "Experiments", icon: FlaskConical },
  { href: "/tasks", label: "Tasks & Milestones", icon: ListTodo },
  { href: "/documents", label: "Documents", icon: FileText },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const APP_TITLE = "Vallinate | KitchenIQ Command Centre";
export const APP_SHORT = "KitchenIQ";
export const COMPANY = "Vallinate";
