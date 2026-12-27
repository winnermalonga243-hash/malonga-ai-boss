import { requireUser } from "@/lib/supabase";
import { Shell } from " ./ui.";

const STATUS = { prospect: "Prospects", contacte: "Contactés", interesse: "Intéressés", client: "Clients", perdu: "Perdus" };

export default async function Dashboard() {
  const { db, profile, orgId } = await requireUser();
  const month = new Date().toISOString().slice(0, 7) + "-01";

  const [counts, sub, usage] = await Promise.all([
    Promise.all(Object.keys(STATUS).map((s) =>
      db.from("contacts").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("status", s))),
    db.from("subscriptions").select("status, current_period_end, plans(name, monthly_contact_limit)").eq("organization_id", orgId).single(),
    db.from("usage_counters").select("contacts_created").eq("organization_id", orgId).eq("month", month).maybeSingle(),
  ]);
  if (counts.some((c) => c.error) || sub.error || usage.error) throw new Error("Lecture du tableau de bord impossible.");

  const row = sub.data as unknown as {
    status: string; current_period_end: string | null; plans: { name: string; monthly_contact_limit: number | null };
  };
  // Même règle que la base : un abonnement expiré retombe en FREE
  const active = row.status === "active" && (!row.current_period_end || new Date(row.current_period_end) > new Date());
  let plan = row.plans;
  if (!active) {
    const free = await db.from("plans").select("name, monthly_contact_limit").eq("code", "free").single();
    if (free.error) throw new Error("Forfait introuvable.");
    plan = free.data;
  }
  const max = Math.max(1, ...counts.map((c) => c.count ?? 0));

  return (
    <Shell admin={profile.role === "admin"}>
      <h1 className="text-2xl font-semibold">Bonjour, {profile.full_name}</h1>
      <section className="carte">
        <p className="text-white/60">Forfait <strong className="text-or">{plan.name}</strong></p>
        <p>{usage.data?.contacts_created ?? 0} / {plan.monthly_contact_limit ?? "illimité"} contacts ajoutés ce mois (UTC)</p>
      </section>
      <section className="carte space-y-3">
        <h2 className="font-semibold">Pipeline commercial</h2>
        {Object.values(STATUS).map((label, i) => (
          <div key={label}>
            <div className="flex justify-between text-sm"><span>{label}</span><span>{counts[i].count ?? 0}</span></div>
            <div className="h-2 rounded bg-white/10">
              <div className="h-2 rounded bg-electrique transition-all" style={{ width: `${((counts[i].count ?? 0) / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </section>
    </Shell>
  );
}
