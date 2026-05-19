import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: '预约送水 - 桶装水预约配送',
  description: '在线预约桶装水配送，方便快捷',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>💧</text></svg>" />
      </head>
      <body className="bg-sky-50 min-h-screen">
        <Navbar />
        <main className="max-w-lg mx-auto px-4 pb-24">{children}</main>
      </body>
    </html>
  );
}
