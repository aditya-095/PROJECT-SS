import type { Metadata } from "next";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Side Street — Find your place",
  description:
    "A simpler way to discover budget-friendly rental homes and hostel beds and connect directly with property owners.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F6F2EA] text-[#1C201D]">
        {children}
      </body>
    </html>
  );
}
