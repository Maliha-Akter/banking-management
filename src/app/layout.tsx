import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import ReduxProvider from "@/components/ReduxProvider";
import { ThemeProvider } from "@/components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Finova | Digital Banking & Financial Management",
    template: "%s | Finova",
  },
  description:
    "Discover a new era of secure, seamless digital banking with Finova.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F2F8F6] text-[#1B2330] dark:bg-slate-950 dark:text-slate-100 transition-colors">
        <ThemeProvider>
          <ReduxProvider>
            <main className="grow flex flex-col">{children}</main>

            <ToastContainer
              position="top-right"
              autoClose={3000}
              toastClassName="rounded-xl shadow-md border border-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 text-sm font-medium text-[#1B2330]"
            />
          </ReduxProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}