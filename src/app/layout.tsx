import type { Metadata, Viewport } from "next";
import { Anton, Montserrat } from "next/font/google";
import "./globals.css";

// Montserrat is what the Beach, Please! app and site use for text. Their display
// face (ABC Gravity) is a paid font, so Anton stands in for the condensed headlines.
const body = Montserrat({ variable: "--font-body", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700", "800", "900"] });
const display = Anton({ variable: "--font-display", subsets: ["latin", "latin-ext"], weight: "400" });

export const metadata: Metadata = {
  title: "Beach, Please! · Quests",
  description: "Misiuni, puncte și filme personale la festival. Conținut la comandă pentru sponsori.",
  // iPhone: opened from the home screen it runs full screen, under a black status bar.
  appleWebApp: { capable: true, title: "BP Quests", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#050505",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
