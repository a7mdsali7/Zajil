import type { Metadata, Viewport } from "next";
import { Tajawal, Cairo, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/AppProviders";

const tajawal = Tajawal({
  variable: "--font-tajawal",
  subsets: ["arabic"],
  weight: ["500", "700", "800"],
  display: "swap",
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

const DESCRIPTION =
  "بيان توضيحي من زاجل: منصة العملات ليست منصة تداول، وقد تقرر إيقافها نهائياً. زاجل... الرسالة الحقيقية.";
const DESCRIPTION_EN =
  "An official statement from Zajil: the currency page was never a trading platform and has been permanently shut down.";

export const metadata: Metadata = {
  title: {
    default: "زاجل — بيان توضيحي وإيقاف منصة العملات",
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
      { rel: "mask-icon", url: "/icon-512.svg", color: "#09698d" },
    ],
  },
  formatDetection: { telephone: false, email: false, address: false },
  keywords: [
    "زاجل",
    "بيان زاجل",
    "إيقاف زاجل",
    "بيان توضيحي",
    "زاجل للنشر",
    "Zajil",
    "Sudan",
  ],
  authors: [{ name: "Zajil" }],
  openGraph: {
    type: "website",
    locale: "ar_SD",
    alternateLocale: ["en_US"],
    siteName: "زاجل",
    title: "زاجل — بيان توضيحي وإيقاف منصة العملات",
    description: DESCRIPTION,
    images: [
      {
        url: "/closure.jpg",
        width: 1250,
        height: 1250,
        alt: "تم إيقاف منصة زاجل للعملات",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "زاجل — بيان توضيحي وإيقاف منصة العملات",
    description: DESCRIPTION_EN,
    images: ["/closure.jpg"],
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#09698d" },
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
      className={`${tajawal.variable} ${cairo.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className="font-body antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
