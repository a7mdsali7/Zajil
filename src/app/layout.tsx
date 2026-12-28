import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/components/AppProviders";

const DESCRIPTION =
  "زاجل — أسعار العملات مقابل الجنيه السوداني، تحديثات وحاسبة تحويل. زاجل... الرسالة الحقيقية.";
const DESCRIPTION_EN =
  "Zajil — currency rates against the Sudanese pound, updates and a conversion calculator.";

export const metadata: Metadata = {
  metadataBase: new URL("https://zajil.zajilsudan.workers.dev"),
  verification: {
    google: "RjBWkwi8kYavLgsyjd6tgtvtJ5zulFGvmyGVVw-RH-U",
  },
  title: {
    default: "زاجل — أسعار العملات",
    template: "%s · زاجل",
  },
  description: DESCRIPTION,
  manifest: "/manifest.webmanifest",
  applicationName: "زاجل",
  appleWebApp: {
    capable: true,
    title: "زاجل",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon-192.svg", type: "image/svg+xml", sizes: "192x192" },
      { url: "/icon-512.svg", type: "image/svg+xml", sizes: "512x512" },
    ],
    apple: [{ url: "/icon-512.svg", sizes: "180x180", type: "image/svg+xml" }],
    other: [
      { rel: "mask-icon", url: "/icon-512.svg", color: "#671368" },
    ],
  },
  formatDetection: { telephone: false, email: false, address: false },
  keywords: [
    "زاجل",
    "أسعار العملات في السودان",
    "سعر الدولار في السودان",
    "الدولار الأسود",
    "سعر الدولار اليوم",
    "الجنيه السوداني",
    "أسعار العملات مقابل الجنيه السوداني",
    "زاجل للنشر",
    "منصة زاجل للعملات",
    "منصة زاجل للنشر",
    "منصة زاجل",
    "Zajil",
    "Sudan currency rates",
    "USD to SDG",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  authors: [{ name: "Zajil" }],
  openGraph: {
    type: "website",
    locale: "ar_SD",
    alternateLocale: ["en_US"],
    siteName: "زاجل",
    title: "زاجل — أسعار العملات",
    description: DESCRIPTION,
    url: "/",
    images: [{ url: "/icon-512.svg", width: 512, height: 512, alt: "زاجل" }],
  },
  twitter: {
    card: "summary",
    title: "زاجل — أسعار العملات",
    description: DESCRIPTION_EN,
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf5fb" },
    { media: "(prefers-color-scheme: dark)", color: "#671368" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  userScalable: false,
};

const noFlashScript = `
try {
  var t = localStorage.getItem('zajil:theme');
  if (t !== 'light') document.documentElement.classList.add('dark');
  var l = localStorage.getItem('zajil:locale');
  if (l !== 'ar' && l !== 'en') {
    var nav = (navigator.language || 'ar').toLowerCase();
    l = nav.indexOf('en') === 0 ? 'en' : 'ar';
  }
  document.documentElement.setAttribute('lang', l);
  document.documentElement.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
} catch(e) { document.documentElement.classList.add('dark'); }
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
    >
      <head>
        <link rel="preload" href="/fonts/thmanyah-700.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/thmanyah-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className="font-body antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
