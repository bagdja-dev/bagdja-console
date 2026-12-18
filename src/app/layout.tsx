import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import "./globals.css";
import KnowledgeWidget from "@/components/KnowledgeWidget";

export const metadata: Metadata = {
  title: "Bagdja Console",
  description: "Control center for Bagdja",
  icons: {
    icon: '/icon.png',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const routeLocale = headerStore.get("x-bagdja-console-locale");
  const locale =
    routeLocale === "id" || (!routeLocale && cookieStore.get("bagdja_console_locale")?.value === "id")
      ? "id"
      : "en";
  return (
    <html lang={locale}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.lang = window.location.pathname === '/id' ? 'id' : 'en';",
          }}
        />
      </head>
      <body
        className="antialiased"
      >
        {children}
        <KnowledgeWidget />
      </body>
    </html>
  );
}
