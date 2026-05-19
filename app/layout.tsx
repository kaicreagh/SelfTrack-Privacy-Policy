import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ScriptKai — AI Script Breakdown',
  description: 'AI-powered script breakdown for film pre-production. Extract scenes, characters, props, and more in minutes.',
  keywords: 'script breakdown, film production, screenplay, AI, pre-production',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-black text-white antialiased">{children}</body>
    </html>
  );
}
