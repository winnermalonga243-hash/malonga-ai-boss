import Link from "next/link";

export default function Home() {
  return (
    <main style={{
      minHeight: "100vh",
      padding: "40px 20px",
      background: "#080d18",
      color: "white",
      fontFamily: "Arial, sans-serif"
    }}>
      <header style={{maxWidth: 1100, margin: "auto"}}>
        <h1 style={{color: "#38bdf8", fontSize: 32}}>
          MALONGA AI BOSS
        </h1>
        <p>Votre directeur commercial intelligent.</p>
      </header>

      <section style={{
        maxWidth: 1100,
        margin: "70px auto",
        padding: 30,
        background: "#111c30",
        borderRadius: 20
      }}>
        <h2 style={{fontSize: 36}}>
          Développez votre entreprise avec l'IA.
        </h2>
        <p>
          Gérez vos prospects, vos clients, vos produits et vos ventes
          depuis un seul espace.
        </p>
        <Link href="/connexion" style={{
          display: "inline-block",
          marginTop: 20,
          padding: "14px 24px",
          background: "#0284c7",
          color: "white",
          borderRadius: 10,
          textDecoration: "none"
        }}>
          Accéder à mon espace
        </Link>
      </section>
    </main>
  );
}