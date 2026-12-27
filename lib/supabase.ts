import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function supabaseServer() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Les cookies sont mis à jour par le proxy si nécessaire.
          }
        },
      },
    }
  );
}

export async function requireUser() {
  const db = await supabaseServer();

  const {
    data: { user },
    error,
  } = await db.auth.getUser();

  if (error || !user) {
    redirect("/connexion");
  }

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    redirect("/connexion");
  }

  const { data: membership, error: membershipError } = await db
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) {
    redirect("/dashboard");
  }

  return {
    db,
    user,
    profile,
    orgId: membership.organization_id,
  };
}
