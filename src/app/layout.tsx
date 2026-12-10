import { Analytics } from '@vercel/analytics/next';
import type { Metadata } from 'next';
import { Nunito, Rubik } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE_URL } from '@/site';
import './globals.css';

const rubik = Rubik({ subsets: ['latin'], weight: ['600', '800', '900'], variable: '--font-rubik' });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Brrrief', template: '%s · Brrrief' },
  description: 'The daily brief on what moved, what needs attention and what has gone cold.',
  openGraph: { siteName: 'Brrrief', type: 'website' },
  twitter: { card: 'summary_large_image' },
  // The page shows a team's names and ticket summaries; keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${rubik.variable} ${nunito.variable}`}>
      <body>
        {children}
        {/* Vercel sets VERCEL at build time; elsewhere the analytics script doesn't exist. */}
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
