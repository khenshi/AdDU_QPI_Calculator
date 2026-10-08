import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";
import { AcademicNavigation } from '@/components/layout/AcademicNavigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import type { Viewport } from 'next'

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession(authOptions)

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>AdDU QPI Calculator</title>
        <meta name="description" content="Calculate your Quality Point Index for Ateneo de Davao University" />
      </head>
      <body className={`${inter.variable} font-sans antialiased min-h-screen flex flex-col selection:bg-primary/10 selection:text-primary`}>
        <Providers session={session}>
          <Navbar />
          <AcademicNavigation />
          <main className="flex-1 flex flex-col">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
