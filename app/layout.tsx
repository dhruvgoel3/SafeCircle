import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import { AuthProvider } from "@/lib/auth";
import DemoSwitcher from "@/components/DemoSwitcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeCircle: tell once, choose who's in your circle",
  description: "A private way for students to ask their university for help. Start anonymously, tell your story once, and decide which teams can see it.",
};

export const viewport: Viewport = { themeColor: "#FFFFFF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <DemoSwitcher />
        </AuthProvider>
      </body>
    </html>
  );
}
