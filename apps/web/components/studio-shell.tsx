import Link from "next/link";
import {
  Activity, BadgeCheck, BookOpen, Boxes, ChevronDown, CircleDollarSign, FlaskConical,
  FolderKanban, GitBranch, LayoutDashboard, MessageSquareText, Plus, Settings, ShieldCheck, Users,
} from "lucide-react";

const navigation = [
  ["Builder", "/app/builder", LayoutDashboard], ["Workforce", "/app/workforce", Users],
  ["Repositories", "/app/repositories", GitBranch], ["Task Factory", "/app/tasks", Boxes],
  ["Agent Sessions", "/app/sessions", Activity], ["Knowledge", "/app/knowledge", BookOpen],
  ["Verification", "/app/verification", BadgeCheck], ["Evolution Lab", "/app/evolution", FlaskConical],
] as const;

export function StudioShell({ children, organizationName = "No organization" }: { children: React.ReactNode; organizationName?: string }) {
  return <div className="studio-shell">
    <aside className="studio-rail" aria-label="Primary navigation">
      <Link className="rail-logo" href="/app/builder" aria-label="Autera builder">A</Link>
      <nav>{navigation.map(([label, href, Icon], index) => <Link className={`rail-link ${index === 0 ? "active" : ""}`} href={href} key={href} aria-label={label} title={label}><Icon size={19}/></Link>)}</nav>
      <div className="rail-bottom"><Link className="rail-link" href="/app/approvals" aria-label="Approvals" title="Approvals"><ShieldCheck size={19}/></Link><Link className="rail-link" href="/app/settings" aria-label="Settings" title="Settings"><Settings size={19}/></Link><span className="rail-avatar" aria-label="Current account">AU</span></div>
    </aside>
    <aside className="studio-sidebar">
      <div className="studio-brand"><span>Autera</span><span className="studio-plan">LOCAL</span></div>
      <button className="workspace-select" type="button"><span><span className="workspace-avatar">{organizationName.charAt(0).toUpperCase() || "A"}</span>{organizationName}</span><ChevronDown size={15}/></button>
      <div className="studio-section-head"><span>Projects</span><FolderKanban size={16}/></div>
      <Link className="new-project-link" href="/app/tasks/new"><Plus size={16}/>New project</Link>
      <div className="studio-section-head"><span>Chats</span><ChevronDown size={15}/></div>
      <div className="chat-period">Today</div>
      <Link className="chat-row active" href="/app/builder"><MessageSquareText size={16}/><span><strong>Product workspace</strong><small>Build, inspect and ship</small></span></Link>
      <div className="chat-period">Operations</div>
      <Link className="chat-row" href="/app/tasks"><Boxes size={16}/><span><strong>Task Factory</strong><small>Compiled objectives</small></span></Link>
      <Link className="chat-row" href="/app/sessions"><Activity size={16}/><span><strong>Agent sessions</strong><small>Execution evidence</small></span></Link>
      <div className="studio-sidebar-foot"><Link href="/app/budget"><CircleDollarSign size={16}/>Budget & usage</Link><Link href="/docs"><BookOpen size={16}/>Documentation</Link></div>
    </aside>
    <div className="studio-main">{children}</div>
  </div>;
}
