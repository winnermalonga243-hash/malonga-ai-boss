import Link from "next/link";
import { signIn } from "../../actions";

export default async function Connexion({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m } = await searchParams;

  return (
    <main style={{ maxWidth: 440, margin: "80px auto", padding: 24 }}>
      <h1>MALONGA AI BOSS</h1>
      <h2>Connexion</h2>

      {m && <p>{m}</p>}

      <form action={signIn}>
        <input name="email" type="email" placeholder="Adresse e-mail" required />
        <input name="password" type="password" placeholder="Mot de passe" required />
        <button type="submit">Se connecter</button>
      </form>

      <p>Pas encore de compte ? <Link href="/inscription">Créer un compte</Link></p>
    </main>
  );
}
