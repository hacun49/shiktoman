import "./globals.css";
import type { Metadata } from "next";
import LanguageProvider from "./language-provider";
export const metadata: Metadata = { title:"SHIK TOMAN | صرافی", description:"نمایش نرخ ارز و ثبت درخواست خرید و فروش ارز" };
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="fa" dir="rtl"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}