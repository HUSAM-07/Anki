import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Anki — First Principles",description:"Learn deeply. Remember deliberately. Build something.",icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
