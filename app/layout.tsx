import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Navbar from "@/components/Navbar";
import LightRays from "@/components/LightRays";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vizi — Showcase & Discover Projects",
  description: "Share, manage, and explore creative software and design projects.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full overflow-x-hidden bg-[#040711] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100">
        <div className="pointer-events-none fixed inset-0 z-0">
          <LightRays
            raysOrigin="top-center"
            raysColor="#38bdf8"
            raysSpeed={1.1}
            lightSpread={0.75}
            rayLength={2.4}
            glow={0.65}
            haze={0.3}
            followMouse={true}
            mouseInfluence={0.14}
            cursorShadow={true}
            clickPulse={true}
            opacity={0.75}
          />
        </div>

        <div className="relative z-10 flex min-h-screen flex-col">
          <Providers>
            <Navbar />
            {children}
          </Providers>
        </div>
      </body>
    </html>
  );
}
