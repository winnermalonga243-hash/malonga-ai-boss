import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MALONGA AI BOSS",
  description: "Votre directeur commercial virtuel.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
