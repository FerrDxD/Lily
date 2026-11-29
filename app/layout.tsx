import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Noto_Serif } from 'next/font/google';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const display = Noto_Serif({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-noto-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lily Chat',
  description: 'Ruang obrolan pribadi.',
  manifest: '/manifest.webmanifest',
  icons: [
    {
      url: '/favicon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
    },
    {
      url: '/icon.svg',
      sizes: '512x512',
      type: 'image/png',
    },
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Lily Chat',
  },
};

export const viewport: Viewport = {
  themeColor: '#100E14',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className={`h-full ${sans.variable} ${display.variable}`}>
      <body className="min-h-full bg-canvas font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}