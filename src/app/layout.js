import { Inter } from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/layout/PwaRegister";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata = {
  title: "TMAS | Texas Multimedia Attendance System",
  description:
    "Student attendance management for the Multimedia Production Department, Texas College of Management & IT.",
  applicationName: "TMAS",
  appleWebApp: {
    capable: true,
    title: "TMAS",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/pwa-icon?size=192",
    apple: "/pwa-icon?size=180",
  },
};

export const viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}