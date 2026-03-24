import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "Konverta ERP Comercial",
  description: "Sistema de gestão comercial e financeira",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Previne flash de tema errado antes da hidratação */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem('erp-theme')||'dark';document.documentElement.setAttribute('data-theme',t);})();`,
          }}
        />
      </head>
      <body style={{ margin: 0, display: "flex", minHeight: "100vh" }}>
        <ThemeProvider>
          <Sidebar />
          <main style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", overflow: "hidden" }}>
            <TopBar />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }}>
              {children}
            </div>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
