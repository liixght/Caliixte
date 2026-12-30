import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { APP_NAME, APP_TAGLINE, APP_THEME_COLOR } from "@/config";
import TabBar from "@/components/TabBar";
import OnboardingGate from "@/components/OnboardingGate";
import InstallGate from "@/components/InstallGate";
import SessionExitGuard from "@/components/SessionExitGuard";
import ReminderManager from "@/components/ReminderManager";
import UpdateReadyBanner from "@/components/UpdateReadyBanner";
import OfflineStatusBanner from "@/components/OfflineStatusBanner";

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
  // Let the OS keyboard overlay the app instead of resizing the page on
  // Chromium. Field screens reserve bottom room for it, so the app stays put.
  interactiveWidget: "overlays-content",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}
      >
        <InstallGate>
          <OnboardingGate>
            <OfflineStatusBanner />
            <SessionExitGuard>
              {children}
              <ReminderManager />
              <UpdateReadyBanner />
              <TabBar />
            </SessionExitGuard>
          </OnboardingGate>
        </InstallGate>
      </body>
    </html>
  );
}
