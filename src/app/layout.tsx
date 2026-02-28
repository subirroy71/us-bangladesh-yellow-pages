import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { CopyDeterrent } from "@/components/directory/copy-deterrent";
import { activeTheme } from "@/lib/theme";
import { getThemeOverrides } from "@/lib/theme-overrides";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: activeTheme.communityName,
  description: activeTheme.communityTagline,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const overrides = await getThemeOverrides();
  const overrideStyle = Object.keys(overrides).length
    ? (overrides as Record<string, string>)
    : undefined;

  return (
    <html
      lang="en"
      className={activeTheme.cssClass}
      style={overrideStyle as React.CSSProperties}
    >
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Toaster />
        <CopyDeterrent />
      </body>
    </html>
  );
}
