import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Mufaddhol - Fadd Graphics",
  description: "Design, creative media, and tech portfolio by Mufaddhol (Fadd Graphics).",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "Mufaddhol - Fadd Graphics",
    description: "Design, creative media, and tech portfolio by Mufaddhol (Fadd Graphics).",
    images: ["/preview.png"],
    locale: "id_ID",
    type: "website",
    siteName: "Fadd Graphics",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mufaddhol - Fadd Graphics",
    description: "Design, creative media, and tech portfolio by Mufaddhol (Fadd Graphics).",
    images: ["/preview.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster
            richColors
            position="top-center"
            toastOptions={{
              className: "!rounded-[12px] !border-[var(--lt-border-subtle)] !backdrop-blur-xl",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
