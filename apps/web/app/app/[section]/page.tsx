import Link from "next/link";
import { notFound } from "next/navigation";

const sections: Record<string, string> = {
  repositories: "Repositories",
  knowledge: "Knowledge",
  verification: "Verification",
  budget: "Budget",
  approvals: "Approvals",
  settings: "Settings",
};

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const title = Object.hasOwn(sections, section) ? sections[section] : undefined;
  if (!title) notFound();

  return <main className="page">
    <header className="page-head"><h1>{title}</h1></header>
    <section className="card">
      <div className="empty"><div>
        <strong>This view isn’t connected yet</strong>
        <p>Use the builder or Task Factory to work with your current organization.</p>
        <Link className="button secondary studio-empty-action" href="/app/builder">Open builder</Link>
      </div></div>
    </section>
  </main>;
}
