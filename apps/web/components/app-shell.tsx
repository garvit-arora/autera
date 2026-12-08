import Link from "next/link";
import { Activity, BadgeCheck, BookOpen, Boxes, ChevronDown, CircleDollarSign, FlaskConical, GitBranch, LayoutDashboard, Settings, ShieldCheck, Users } from "lucide-react";
import { Logo } from "./logo";

const navigation = [
  ["Mission Control", "/app", LayoutDashboard], ["Workforce", "/app/workforce", Users], ["Repositories", "/app/repositories", GitBranch], ["Task Factory", "/app/tasks", Boxes], ["Agent Sessions", "/app/sessions", Activity], ["Knowledge", "/app/knowledge", BookOpen], ["Verification", "/app/verification", BadgeCheck], ["Evolution Lab", "/app/evolution", FlaskConical]
] as const;
export function AppShell({ children, organizationName = "No organization" }: { children: React.ReactNode; organizationName?: string }) {
  return <div className="app-frame"><aside className="sidebar"><Logo href="/app" /><div className="org-select"><span>{organizationName}</span><ChevronDown size={14} /></div><div className="side-section">Factory</div><nav aria-label="Application">{navigation.map(([label, href, Icon], index) => <Link className={`side-link ${index === 0 ? "active" : ""}`} href={href} key={href}><Icon size={15} />{label}</Link>)}</nav><div className="side-section">Governance</div><Link className="side-link" href="/app/budget"><CircleDollarSign size={15}/>Budget</Link><Link className="side-link" href="/app/approvals"><ShieldCheck size={15}/>Approvals</Link><Link className="side-link" href="/app/settings"><Settings size={15}/>Settings</Link></aside><div className="app-main"><header className="app-topbar"><span className="breadcrumb">Autera / {organizationName}</span><span className="tag"><span className="status-dot" /> control plane online</span></header>{children}</div></div>;
}
