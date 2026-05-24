import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { Navbar } from "@/components/layout/Navbar";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>AdDU QPI Calculator</title>
        <meta name="description" content="Calculate your Quality Point Index for Ateneo de Davao University" />
      </head>
      <body className={`${inter.variable} font-sans antialiased min-h-screen flex flex-col selection:bg-primary/10 selection:text-primary`}>
        <Providers>
          <Navbar />
          <main className="flex-1 flex flex-col">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
