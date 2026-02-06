import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HireAI - AI-Powered Hiring Assessments",
  description: "AI-powered hiring assessment platform for modern recruitment",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              <Link href="/" className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-sm">AI</span>
                </div>
                <span className="font-semibold text-lg">HireAI</span>
              </Link>
              <nav className="flex items-center gap-6">
                <Link href="/recruiter" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  Recruiter
                </Link>
                <Link href="/assessment" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  Assessment
                </Link>
                <Link href="/results" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  Results
                </Link>
              </nav>
            </div>
          </div>
        </header>
        <main className="min-h-[calc(100vh-4rem)]">
          {children}
        </main>
      </body>
    </html>
  );
}
