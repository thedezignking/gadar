import "./discovery.css";
import "./globals.css";
import "./footer.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Gadar — Good things happen together",
  robots: { index: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
