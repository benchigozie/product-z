import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Manrope } from 'next/font/google';
import { ModalProvider } from '@/components/ui/ModalProvider';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-primary',
});

export const metadata: Metadata = {
  title: 'Product Z',
  description: 'Housing intelligence',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} font-primary`}>
        <AuthProvider>
          <ModalProvider>
          {children}
          </ModalProvider>
        </AuthProvider>
      </body>
    </html>
  );
}