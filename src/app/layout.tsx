import type { Metadata, Viewport } from "next";
import { Heebo, Quicksand, Rubik } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { CloudSync } from "@/components/auth/CloudSync";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import "./globals.css";

/** Body text: Heebo reads cleanly in Hebrew and Latin at small sizes. */
const heebo = Heebo({
  variable: "--font-heebo",
  subsets: ["hebrew", "latin"],
  weight: ["400", "500", "600", "700"],
});

/** Headings: Rubik's soft corners echo the rounded wordmark and support Hebrew. */
const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["hebrew", "latin"],
  weight: ["500", "600", "700"],
});

/** Wordmark and large numerals only. */
const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Japanuva · תכנון טיול משפחתי ליפן",
    template: "%s · Japanuva",
  },
  description:
    "תכנון טיול משפחתי ליפן: מסלול יומי, לינה, תחבורה, JR Pass, Suica והכנות לפני הטיסה.",
  applicationName: "Japanuva",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Japanuva",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/logo.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#E3DBCC" },
    { media: "(prefers-color-scheme: dark)", color: "#1F1D1A" },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="he"
      dir="rtl"
      className={`${heebo.variable} ${rubik.variable} ${quicksand.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans">
        <ThemeProvider>
          <AuthProvider>
            <SmoothScroll>
              <AppShell>{children}</AppShell>
              <CloudSync />
              <ServiceWorkerRegister />
            </SmoothScroll>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
