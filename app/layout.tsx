import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "TreinoJunto",
  description: "Treino, evolução e resultados, juntos.",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "TreinoJunto" },
};

// Aplica o tema salvo antes da página aparecer, para não piscar. O padrão é o escuro.
const aplicarTema = `(function(){try{var t=localStorage.getItem("tj-tema");document.documentElement.dataset.tema=(t==="light"||t==="dark")?t:"dark";}catch(e){document.documentElement.dataset.tema="dark";}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={jakarta.variable} data-tema="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: aplicarTema }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
