import Link from "next/link";
import { signUp } from "../../actions";

export default async function Inscription({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m } = await searchParams;

  return (
    <main style={{ maxWidth: 440, margin: "80px auto", padding: 24 }}>
      <h1>MALONGA AI BOSS</h1>
      <h2>Créer un compte</h2>

      {m && <p>{m}</p>}

      <form action={signUp}>
        <input name="full_name" placeholder="Nom complet" required />
        <input name="email" type="email" placeholder="Adresse e-mail" required />
        <input name="password" type="password" placeholder="Mot de passe" minLength={8} required />
        <button type="submit">Créer mon compte</button>
      </form>

      <p>Déjà inscrit ? <Link href="/connexion">Se connecter</Link></p>
    </main>
  );
}
