import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import ServiceWorkerRegister from "./sw-register";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { PWAProvider } from "@/components/providers/pwa-provider";
import { InstallAppModal } from "@/components/pwa/InstallAppModal";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "Waghamba Sports Hub",
  description: "Institutional Physical Education & Sports Management System",
  icons: {
    icon: "/icon-192.png",
    shortcut: "/icon-192.png",
    apple: "/icon-512.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WGB Sports",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F2F7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredPwaPrompt=e;});`,
          }}
        />
      </head>
      <body className="antialiased font-sans overflow-x-clip min-h-screen w-full max-w-full" suppressHydrationWarning>
        <FirebaseClientProvider>
          <PWAProvider>
            <ServiceWorkerRegister />
            {children}
            <InstallAppModal />
            <Toaster />
          </PWAProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
