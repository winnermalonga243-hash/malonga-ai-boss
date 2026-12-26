
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, supabaseServer } from "@/lib/supabase";

const text = (f: FormData, k: string) =>
  String(f.get(k) ?? "").trim();

const back = (path: string, message: string): never =>
  redirect(`${path}?m=${encodeURIComponent(message)}`);

const validId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

const statuses = ["prospect", "contacte", "interesse", "client", "perdu"];

export async function signIn(form: FormData) {
  const db = await supabaseServer();

  const { error } = await db.auth.signInWithPassword({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
  });

  if (error) {
    back("/connexion", "Connexion impossible. Vérifiez vos identifiants.");
  }

  redirect("/dashboard");
}

export async function signUp(form: FormData) {
  const db = await supabaseServer();

  const { data, error } = await db.auth.signUp({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
    options: {
      data: { full_name: text(form, "full_name") },
    },
  });

  if (error) {
    back("/inscription", "Inscription impossible. Vérifiez vos informations.");
  }

  if (!data.session) {
    back("/connexion", "Vérifiez votre boîte mail pour confirmer votre adresse.");
  }

  redirect("/dashboard");
}

export async function signOut() {
  const db = await supabaseServer();
  await db.auth.signOut();
  redirect("/");
}

export async function addContact(form: FormData) {
  const { db, user, orgId } = await requireUser();

  const name = text(form, "name");

  if (!name) {
    back("/prospects", "Le nom est obligatoire.");
  }

  const { error } = await db.from("prospects").insert({
    user_id: user.id,
    organization_id: orgId,
    name,
    email: text(form, "email") || null,
    phone: text(form, "phone") || null,
    company: text(form, "company") || null,
    status: "prospect",
  });

  if (error) {
    back("/prospects", "Enregistrement impossible. Vérifiez les informations.");
  }

  revalidatePath("/prospects");
  revalidatePath("/dashboard");
}

export async function setStatus(form: FormData) {
  const { db, user, orgId } = await requireUser();

  const id = text(form, "id");
  const status = text(form, "status");

  if (!validId(id) || !statuses.includes(status)) {
    back("/prospects", "Informations invalides.");
  }

  const { error } = await db
    .from("prospects")
    .update({ status })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("organization_id", orgId);

  if (error) {
    back("/prospects", "Mise à jour impossible.");
  }

  revalidatePath("/prospects");
  revalidatePath("/dashboard");
}

export async function deleteContact(form: FormData) {
  const { db, user, orgId } = await requireUser();

  const id = text(form, "id");

  if (!validId(id)) {
    back("/prospects", "Identifiant invalide.");
  }

  const { error } = await db
    .from("prospects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("organization_id", orgId);

  if (error) {
    back("/prospects", "Suppression impossible.");
  }

  revalidatePath("/prospects");
  revalidatePath("/dashboard");
}
