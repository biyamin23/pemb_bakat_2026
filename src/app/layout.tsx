import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthContext";
import { ErrorToast } from "@/components/ui/ErrorToast";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pembangunan Bakat MRSM",
  description: "Sistem pengurusan kokurikulum dan laporan pertemuan MRSM",
  // og:image comes from app/opengraph-image.png; on Vercel its URL uses the production domain.
  openGraph: {
    title: "Pembangunan Bakat MRSM",
    description: "Sistem pengurusan kokurikulum dan laporan pertemuan MRSM",
    siteName: "Pembangunan Bakat MRSM",
    locale: "ms_MY",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ms"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <ErrorToast />
      </body>
    </html>
  );
}
