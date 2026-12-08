"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Activity, BadgeCheck, BookOpen, Boxes, CircleDollarSign, Code2, FlaskConical,
  GitBranch, History, LayoutDashboard, Menu, MessageSquareText, Plus, Settings, ShieldCheck, Users,
} from "lucide-react";

const features = [
  ["Builder", "/app/builder", MessageSquareText],
  ["Mission Control", "/app", LayoutDashboard],
  ["Workforce", "/app/workforce", Users],
  ["Repositories", "/app/repositories", GitBranch],
  ["Task Factory", "/app/tasks", Boxes],
  ["Agent Sessions", "/app/sessions", Activity],
  ["Knowledge", "/app/knowledge", BookOpen],
  ["Verification", "/app/verification", BadgeCheck],
  ["Evolution Lab", "/app/evolution", FlaskConical],
  ["Version history", "/app/history", History],
  ["Budget", "/app/budget", CircleDollarSign],
  ["Approvals", "/app/approvals", ShieldCheck],
  ["Settings", "/app/settings", Settings],
] as const;

type Chat = { id: string; title: string };
type Chats = Chat[] | undefined;

function ChatHistory({ chats, selected }: { chats: Chats; selected: string | null }) {
  return <>
    <Link className="studio-new-chat" href="/app/builder"><Plus size={17}/>New chat</Link>
    {!chats ? <p className="chat-period">Chat history is unavailable.</p>
      : chats.length === 0 ? <p className="chat-period">No saved chats yet.</p>
        : <nav className="studio-chat-list" aria-label="Chat history">{chats.map(chat => {
          const active = selected === chat.id;
          return <Link key={chat.id} className={active ? "chat-row active" : "chat-row"} aria-current={active ? "page" : undefined}
            title={chat.title} href={"/app/builder?chat=" + chat.id}><Code2 size={16}/><span><strong>{chat.title}</strong></span></Link>;
        })}</nav>}
  </>;
}

export function StudioShell({ children, chats, accountName }: { children: React.ReactNode; chats: Chats; accountName: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const selected = pathname === "/app/builder" ? search.get("chat") : null;
  const initials = accountName.trim().split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join("").toUpperCase();
  const isActive = (href: string) => pathname === href || (href !== "/app" && pathname.startsWith(href + "/"));

  return <div className="studio-shell">
    <aside className="studio-rail" aria-label="Feature shortcuts">
      <Link className="rail-logo" href="/app/builder" aria-label="Autera builder">A</Link>
      <nav aria-label="Features">{features.map(([label, href, Icon]) => {
        const active = isActive(href);
        return <Link className={active ? "rail-link active" : "rail-link"} href={href} key={href} aria-current={active ? "page" : undefined} aria-label={label}>
          <Icon size={19}/><span className="studio-tooltip" aria-hidden="true">{label}</span>
        </Link>;
      })}</nav>
      <div className="rail-bottom"><span className="rail-avatar" title={accountName} aria-label={accountName}>{initials}</span></div>
    </aside>
    <aside className="studio-sidebar studio-history" aria-label="Saved chats">
      <h2>Chats</h2>
      <ChatHistory chats={chats} selected={selected}/>
    </aside>
    <div className="studio-main">
      <details className="studio-compact-nav" key={pathname + selected}>
        <summary><Menu size={18} aria-hidden="true"/>Workspace</summary>
        <nav aria-label="Feature links">
          {features.map(([title, href, Icon]) => <Link key={href} className="chat-row" aria-current={isActive(href) ? "page" : undefined} href={href}><Icon size={16}/><strong>{title}</strong></Link>)}
        </nav>
        <div className="studio-compact-history"><ChatHistory chats={chats} selected={selected}/></div>
      </details>
      {children}
    </div>
  </div>;
}
