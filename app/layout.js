import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { APP_NAME, APP_TAGLINE, APP_THEME_COLOR } from "@/config";
import TabBar from "@/components/TabBar";
import OnboardingGate from "@/components/OnboardingGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata = {
  title: APP_NAME,
  description: APP_TAGLINE,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: APP_THEME_COLOR,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets us pad for the iPhone home indicator via safe-area insets
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased`}
      >
        <OnboardingGate>
          {children}
          <TabBar />
        </OnboardingGate>
      </body>
    </html>
  );
}
