import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Confluence Terminal · 800+ Pair Binance Scanner',
  description:
    'Institutional-grade Crypto Multi-Theory Confluence Terminal & 800+ Pair Binance Scanner.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="font-sans antialiased bg-[#0D131A] text-slate-100">
        {children}
        <Script
          data-cfasync="false"
          src="https://abscloud.org/1/09d88bc0cf456f48218cf88b74643c06"
          strategy="afterInteractive"
        />
        <Script
          async
          fetchPriority="high"
          data-cfasync="false"
          src="https://bauval.org/21/abc1b640d86433a922bcea3cb1f71607"
          strategy="afterInteractive"
        />
        <Script
          data-cfasync="false"
          src="https://bauval.org/14/c1095a2687a0bdc152653d9c0300c51c"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
