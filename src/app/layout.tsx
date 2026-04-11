import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ui/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Phishing Detection Platform - Security Awareness Training",
  description: "Comprehensive phishing email detection and security awareness platform with real-time threat analysis and reporting.",
  keywords: ["phishing detection", "security awareness", "email security", "cybersecurity", "threat analysis", "Next.js", "TypeScript"],
  authors: [{ name: "Security Team" }],
  openGraph: {
    title: "Phishing Detection Platform",
    description: "Advanced phishing detection and security awareness training platform",
    url: "https://localhost:3000",
    siteName: "Phishing Detection Platform",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Phishing Detection Platform",
    description: "Advanced phishing detection and security awareness training platform",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
