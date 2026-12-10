import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CrmProvider } from "@/context/CrmContext";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Brandtalks Media CRM - Lead & Client Management",
  description: "Brandtalks Media official CRM for lead qualification, client relationships, and payment tracking.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Brandtalks CRM",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1B2330",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  const initialSession = session
    ? {
        realUser: session.realUser,
        effectiveUser: session.effectiveUser,
        isSwitched: session.isSwitched,
      }
    : null;

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased font-sans bg-crm-bg dark:bg-[#0B0D1E] text-crm-navy dark:text-[#F3F4F8] transition-colors duration-200">
        <PwaRegister />
        <CrmProvider initialSession={initialSession}>{children}</CrmProvider>
      </body>
    </html>
  );
}
