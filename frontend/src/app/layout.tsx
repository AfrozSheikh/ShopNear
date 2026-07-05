import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Providers from "../components/Providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShopNear — Discover Shops & Products Near You",
  description: "ShopNear connects you with shops, real-time stock, and same-day delivery from stores around you. Find nearby groceries, electronics, fashion, services & more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className={`${inter.className} min-h-full flex flex-col bg-white text-secondary-900`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

