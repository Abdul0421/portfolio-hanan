import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { PublicChrome } from "@/components/PublicChrome";
import { siteUrl } from "@/lib/site";
import { getPortfolioState } from "@/lib/store";
import "./globals.css";

const din = localFont({
  src: [
    { path: "./fonts/dinish-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/dinish-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/dinish-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-din",
  display: "swap",
});

const hubot = localFont({
  src: "./fonts/hubot-sans-latin-variable.woff2",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  variable: "--font-hubot",
  display: "swap",
});

const description =
  "Abdul Rasyid Fadhilah Hanan, Industrial Engineering student at Telkom University Purwokerto building Information Systems, HSE (K3) monitoring, and AI Computer Vision systems.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "Abdul Rasyid Fadhilah Hanan | Industrial Engineering, HSE & AI",
    template: "%s | Abdul Hanan",
  },
  description,
  openGraph: {
    type: "website",
    siteName: "Abdul Rasyid Fadhilah Hanan",
    title: "Abdul Rasyid Fadhilah Hanan | Industrial Engineering, HSE & AI",
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#e9e7f1" };

const introGate = `try{var d=document.documentElement;try{if(localStorage.getItem("ah-theme")==="dark")d.dataset.theme="dark"}catch(e){}var calm=matchMedia("(prefers-reduced-motion: reduce)").matches;if(!calm)d.dataset.motion="full";if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("ah-intro")&&(!calm||matchMedia("(pointer: coarse)").matches)){d.dataset.intro="play";setTimeout(function(){if(!window.ahIntro)delete d.dataset.intro},7000)}}catch(e){}`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = await getPortfolioState();

  return (
    <html
      lang="en"
      className={`${din.variable} ${hubot.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: introGate }} />
      </head>
      <body>
        <a className="btn skip" href="#main">
          Skip to content
        </a>
        <PublicChrome cvUrl={state.profile.cvUrl} />
        {children}
      </body>
    </html>
  );
}
