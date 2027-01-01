import type { Metadata } from 'next';
import './globals.css';
import { InventoryProvider } from '@/context/InventoryContext';

export const metadata: Metadata = {
  title: 'Educate Me Foundation — Programs Inventory Management System',
  description:
    'Multi-branch warehouse inventory, custody loans, SOP compliance, and audit management for Educate Me Foundation.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#101828] text-slate-50">
        <InventoryProvider>{children}</InventoryProvider>
      </body>
    </html>
  );
}
