// src/app/layout.tsx
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VendorHub",
  description: "VendorHub",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-NZ" className={jakarta.variable}>
      <body>
        {children}

        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            style: {
              fontSize: "14px",
              fontFamily: "var(--font-jakarta), system-ui, sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
