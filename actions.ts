"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, supabaseServer } from "@/lib/supabase";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (path: string, message: string): never => redirect(`${path}?m=${encodeURIComponent(message)}`);

export async function signIn(form: FormData) {
  const db = await supabaseServer();
  const { error } = await db.auth.signInWithPassword({ email: text(form, "email"), password: String(form.get("password")) });
  if (error) back("/connexion", "Connexion impossible : vérifiez l'email, le mot de passe et la confirmation de votre adresse.");
  redirect("/dashboard");
}

export async function signUp(form: FormData) {
  const db = await supabaseServer();
  const { data, error } = await db.auth.signUp({
    email: text(form, "email"),
    password: String(form.get("password")),
    options: { data: { full_name: text(form, "full_name") } },
  });
  if (error) back("/inscription", "Inscription impossible. Vérifiez l'email et utilisez au moins 8 caractères.");
  if (!data.session) back("/connexion", "Vérifiez votre boîte mail pour confirmer votre adresse, puis connectez-vous.");
  redirect("/dashboard");
}

export async function signOut() {
  const db = await supabaseServer();
  await db.auth.signOut();
  redirect("/");
}

export async function addContact(form: FormData) {
  const { db, orgId } = await requireUser();
  const optional = (k: string) => text(form, k) || null;
  const { error } = await db.from("contacts").insert({
    organization_id: orgId,
    name: text(form, "name"),
    source: text(form, "source"),
    company: optional("company"),
    phone: optional("phone"),
    email: optional("email"),
    city: optional("city"),
    country: optional("country"),
    sector: optional("sector"),
  });
  if (error)
    back("/prospects", error.message.includes("LIMITE_FORFAIT")
      ? "Limite mensuelle de votre forfait atteinte."
      : "Enregistrement impossible. Vérifiez le nom et la source.");
  revalidatePath("/prospects");
  revalidatePath("/dashboard");
}

export async function setStatus(form: FormData) {
  const { db } = await requireUser();
  const { error } = await db.from("contacts").update({ status: text(form, "status") }).eq("id", text(form, "id"));
  if (error) back("/prospects", "Mise à jour impossible.");
  revalidatePath("/prospects");
  revalidatePath("/dashboard");
}

export async function deleteContact(form: FormData) {
  const { db } = await requireUser();
  const { error } = await db.from("contacts").delete().eq("id", text(form, "id"));
  if (error) back("/prospects", "Suppression impossible.");
  revalidatePath("/prospects");
  revalidatePath("/dashboard");
}

