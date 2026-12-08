"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, BadgeCheck, BookOpen, Boxes, CircleDollarSign, FlaskConical,
  GitBranch, LayoutDashboard, Menu, MessageSquareText, Plus, Search, Settings, ShieldCheck, Users,
} from "lucide-react";

const navigation = [
  ["Product workspace", "/app/builder", MessageSquareText], ["Workforce", "/app/workforce", Users],
  ["Repositories", "/app/repositories", GitBranch], ["Task Factory", "/app/tasks", Boxes],
  ["Agent Sessions", "/app/sessions", Activity], ["Knowledge", "/app/knowledge", BookOpen],
  ["Verification", "/app/verification", BadgeCheck], ["Evolution Lab", "/app/evolution", FlaskConical],
] as const;

const workspaceLinks = [
  ...navigation,
  ["Mission Control", "/app", LayoutDashboard],
  ["Budget & usage", "/app/budget", CircleDollarSign],
  ["Approvals", "/app/approvals", ShieldCheck],
  ["Settings", "/app/settings", Settings],
] as const;

export function StudioShell({ children, organizationName, accountName }: { children: React.ReactNode; organizationName?: string; accountName: string }) {
  const pathname = usePathname();
  const [filter, setFilter] = useState("");
  const visibleLinks = workspaceLinks.filter(([title]) => title.toLowerCase().includes(filter.trim().toLowerCase()));
  const initials = accountName.trim().split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join("").toUpperCase();
  const isActive = (href: string) => pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`));
  const actionHref = organizationName ? "/app/tasks/new" : "/onboarding";
  const actionLabel = organizationName ? "New objective" : "Set up organization";
  return <div className="studio-shell">
    <aside className="studio-rail" aria-label="Primary navigation">
      <Link className="rail-logo" href="/app/builder" aria-label="Autera builder">A</Link>
      <nav>{navigation.map(([label, href, Icon]) => {
        const active = isActive(href);
        return <Link className={`rail-link ${active ? "active" : ""}`} href={href} key={href} aria-current={active ? "page" : undefined} aria-label={label} title={label}><Icon size={19}/></Link>;
      })}</nav>
      <div className="rail-bottom"><Link className="rail-link" href="/app/settings" aria-label="Settings" title="Settings"><Settings size={19}/></Link><span className="rail-avatar" title={accountName} aria-label={accountName}>{initials}</span></div>
    </aside>
    <aside className="studio-sidebar">
      <div className="studio-brand">Autera</div>
      <label className="studio-filter"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Filter workspace" placeholder="Filter workspace" value={filter} onChange={event => setFilter(event.target.value)}/></label>
      <div className="studio-section-head">{organizationName ?? "Workspace"}</div>
      <nav className="workspace-links" aria-label="Workspace">
        {visibleLinks.map(([title, href, Icon]) => {
          const active = isActive(href);
          return <Link key={href} className={`chat-row ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} href={href}><Icon size={17}/><span><strong>{title}</strong></span></Link>;
        })}
        {visibleLinks.length === 0 && <p className="chat-period">No matching workspace items.</p>}
      </nav>
      <Link className="new-project-link" href={actionHref}><Plus size={16}/>{actionLabel}</Link>
      <div className="studio-sidebar-foot"><Link href="/docs"><BookOpen size={16}/>Documentation</Link></div>
    </aside>
    <div className="studio-main">
      <details className="studio-compact-nav" key={pathname}>
        <summary><Menu size={18} aria-hidden="true"/>Workspace</summary>
        <nav aria-label="Workspace pages">
          {workspaceLinks.map(([title, href, Icon]) => <Link key={href} className="chat-row" aria-current={isActive(href) ? "page" : undefined} href={href}><Icon size={16}/><strong>{title}</strong></Link>)}
          <Link className="chat-row" href={actionHref}><Plus size={16}/><strong>{actionLabel}</strong></Link>
        </nav>
      </details>
      {children}
    </div>
  </div>;
}
