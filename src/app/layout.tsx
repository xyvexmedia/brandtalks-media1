import type { Metadata } from "next";
import "./globals.css";
import { CrmProvider } from "@/context/CrmContext";

export const metadata: Metadata = {
  title: "Brandtalks Media CRM - Lead & Client Management",
  description: "Brandtalks Media official CRM for lead qualification, client relationships, and payment tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased font-sans bg-crm-bg dark:bg-[#0B0D1E] text-crm-navy dark:text-[#F3F4F8] transition-colors duration-200">
        <CrmProvider>{children}</CrmProvider>
      </body>
    </html>
  );
}
