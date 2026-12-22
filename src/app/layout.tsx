import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import type { Metadata, Viewport } from "next";
import { DISPLAY_SCRIPT } from "@/components/site/display";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME },
};
export const viewport: Viewport = { themeColor: "#17453b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may set data-text and data-motion before React starts.
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col antialiased">
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SCRIPT }} />
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
