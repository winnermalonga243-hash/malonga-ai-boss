"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-sm space-y-4 p-6">
      <p>Une erreur est survenue. Réessayez dans un instant.</p>
      <button className="bouton" onClick={reset}>Réessayer</button>
    </main>
  );
}
