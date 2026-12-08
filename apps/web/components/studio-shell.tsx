"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, BadgeCheck, BookOpen, Boxes, CircleDollarSign, FlaskConical,
  GitBranch, LayoutDashboard, MessageSquareText, Plus, Search, Settings, ShieldCheck, Users,
} from "lucide-react";

const navigation = [
  ["Builder", "/app/builder", LayoutDashboard], ["Workforce", "/app/workforce", Users],
  ["Repositories", "/app/repositories", GitBranch], ["Task Factory", "/app/tasks", Boxes],
  ["Agent Sessions", "/app/sessions", Activity], ["Knowledge", "/app/knowledge", BookOpen],
  ["Verification", "/app/verification", BadgeCheck], ["Evolution Lab", "/app/evolution", FlaskConical],
] as const;

const workspaceLinks = [
  { title: "Product workspace", detail: "Chat, code and preview", href: "/app/builder", icon: MessageSquareText },
  { title: "Task Factory", detail: "Compiled objectives", href: "/app/tasks", icon: Boxes },
  { title: "Agent sessions", detail: "Execution evidence", href: "/app/sessions", icon: Activity },
];

export function StudioShell({ children, organizationName }: { children: React.ReactNode; organizationName?: string }) {
  const pathname = usePathname();
  const [filter, setFilter] = useState("");
  const visibleLinks = workspaceLinks.filter(({title, detail}) =>
    `${title} ${detail}`.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return <div className="studio-shell">
    <aside className="studio-rail" aria-label="Primary navigation">
      <Link className="rail-logo" href="/app/builder" aria-label="Autera builder">A</Link>
      <nav>{navigation.map(([label, href, Icon]) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return <Link className={`rail-link ${active ? "active" : ""}`} href={href} key={href} aria-current={active ? "page" : undefined} aria-label={label} title={label}><Icon size={19}/></Link>;
      })}</nav>
      <div className="rail-bottom"><Link className="rail-link" href="/app/approvals" aria-label="Approvals" title="Approvals"><ShieldCheck size={19}/></Link><Link className="rail-link" href="/app/settings" aria-label="Settings" title="Settings"><Settings size={19}/></Link><span className="rail-avatar" aria-label="Current account">AU</span></div>
    </aside>
    <aside className="studio-sidebar">
      <div className="studio-brand">Autera</div>
      <label className="studio-filter"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Filter workspace" placeholder="Filter workspace" value={filter} onChange={event => setFilter(event.target.value)}/></label>
      <div className="studio-section-head">{organizationName ?? "Workspace"}</div>
      <nav className="workspace-links" aria-label="Workspace">
        {visibleLinks.map(({title, detail, href, icon: Icon}) => {
          const active = pathname === href;
          return <Link key={href} className={`chat-row ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} href={href}><Icon size={17}/><span><strong>{title}</strong><small>{detail}</small></span></Link>;
        })}
        {visibleLinks.length === 0 && <p className="chat-period">No matching workspace items.</p>}
      </nav>
      <Link className="new-project-link" href={organizationName ? "/app/tasks/new" : "/onboarding"}><Plus size={16}/>{organizationName ? "New objective" : "Set up organization"}</Link>
      <div className="studio-sidebar-foot"><Link href="/app/budget"><CircleDollarSign size={16}/>Budget & usage</Link><Link href="/docs"><BookOpen size={16}/>Documentation</Link></div>
    </aside>
    <div className="studio-main">{children}</div>
  </div>;
}
