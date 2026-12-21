import type { Metadata, Viewport } from "next";
import { DM_Mono, Funnel_Display, Instrument_Sans } from "next/font/google";
import ServiceWorker from "@/components/ServiceWorker";
import Sky, { Hills } from "@/components/Sky";
import "./globals.css";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

// Only the logo's wordmark uses Funnel Display.
const funnel = Funnel_Display({
  variable: "--font-funnel",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hue Hunt · Color palette finder for your photos",
  description:
    "Take a photo or choose an image and get its six main colors, each named, with HEX, RGB and HSL ready to copy. Runs on your device; nothing is uploaded.",
  applicationName: "Hue Hunt",
  appleWebApp: { capable: true, title: "Hue Hunt", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#010208",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrument.variable} ${funnel.variable} ${dmMono.variable} antialiased`}>
      <body className="min-h-dvh">
        <Sky />
        <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
          {children}
          <Hills />
        </div>
        <ServiceWorker />
      </body>
    </html>
  );
}
