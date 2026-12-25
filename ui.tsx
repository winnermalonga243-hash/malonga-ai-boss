import Link from "next/link";
import { signOut } from "./actions";

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-bold tracking-wide">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 1l13 7.5v15L16 31 3 23.5v-15z" fill="none" stroke="#d4af37" strokeWidth="2" />
        <path d="M9 22V11l7 7 7-7v11" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="16" cy="7" r="2" fill="#2e8bff" />
      </svg>
      MALONGA <span className="text-or">AI BOSS</span>
    </span>
  );
}

export function Shell({ admin, children }: { admin: boolean; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl p-4">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/dashboard">Tableau de bord</Link>
          <Link href="/prospects">Prospects</Link>
          {admin && <Link href="/admin">Admin</Link>}
          <form action={signOut}><button className="text-white/60">Quitter</button></form>
        </nav>
      </header>
      <main className="space-y-5">{children}</main>
    </div>
  );
}

export function AuthForm({ action, signup, message }: {
  action: (f: FormData) => Promise<void>; signup?: boolean; message?: string;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-5 p-4">
      <Logo />
      <h1 className="text-2xl font-semibold">{signup ? "Créer un compte" : "Connexion"}</h1>
      {message && <p role="alert" className="carte text-or">{message}</p>}
      <form action={action} className="space-y-3">
        {signup && <input className="champ" name="full_name" placeholder="Nom ou activité" required maxLength={120} />}
        <input className="champ" name="email" type="email" placeholder="Email" autoComplete="email" required />
        <input className="champ" name="password" type="password" placeholder="Mot de passe" minLength={8}
          autoComplete={signup ? "new-password" : "current-password"} required />
        <button className="bouton w-full">{signup ? "Créer mon compte" : "Se connecter"}</button>
      </form>
      <Link className="lien" href={signup ? "/connexion" : "/inscription"}>
        {signup ? "J'ai déjà un compte" : "Créer un compte gratuit"}
      </Link>
    </main>
  );
}
