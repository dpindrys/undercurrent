import type { Metadata, Viewport } from "next";
import { Inter, Newsreader } from "next/font/google";
import { RouteProvider } from "@/providers/route-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import "@/styles/globals.css";

const inter = Inter({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-inter",
});

const newsreader = Newsreader({
    subsets: ["latin"],
    display: "swap",
    variable: "--font-newsreader",
});

export const metadata: Metadata = {
    title: "Undercurrent — Is it priced in yet?",
    description: "Check whether real-world consumer buzz is already priced into the stock.",
};

export const viewport: Viewport = {
    colorScheme: "light dark",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`${inter.variable} ${newsreader.variable} scroll-smooth`} suppressHydrationWarning>
            <body className="min-h-full bg-primary antialiased">
                <RouteProvider>
                    <ThemeProvider>{children}</ThemeProvider>
                </RouteProvider>
            </body>
        </html>
    );
}
