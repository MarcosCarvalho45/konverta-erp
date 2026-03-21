import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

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
    <html lang="pt-BR" style={{ backgroundColor: "#0b1322" }}>
      <body style={{ margin: 0, display: "flex", minHeight: "100vh", backgroundColor: "#0b1322", color: "#f1f5f9" }}>
        <Sidebar />
        <main style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", backgroundColor: "#0b1322", position: "relative" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", backgroundColor: "#0b1322", minHeight: "100vh" }}>
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
