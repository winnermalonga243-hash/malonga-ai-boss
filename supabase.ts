import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Dans un Server Component, proxy.ts se charge du rafraîchissement
          }
        },
      },
    },
  );
}

/** Utilisateur vérifié, son profil et son organisation. Redirige sinon. */
export async function requireUser() {
  const db = await supabaseServer();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/connexion");

  const [profile, member] = await Promise.all([
    db.from("profiles").select("full_name, role").eq("id", user.id).single(),
    db.from("organization_members").select("organization_id").eq("user_id", user.id).limit(1).single(),
  ]);
  if (profile.error || member.error) throw new Error("Compte introuvable. La migration SQL est-elle appliquée ?");

  return { db, user, profile: profile.data, orgId: member.data.organization_id as string };
}
