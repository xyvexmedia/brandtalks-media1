import type { Metadata } from "next";
import "./globals.css";
import { CrmProvider } from "@/context/CrmContext";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Brandtalks Media CRM - Lead & Client Management",
  description: "Brandtalks Media official CRM for lead qualification, client relationships, and payment tracking.",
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
        <CrmProvider initialSession={initialSession}>{children}</CrmProvider>
      </body>
    </html>
  );
}
