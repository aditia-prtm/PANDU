import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  applicationName: "Pandu",
  title: {
    default: "Pandu: Asisten Beasiswa Mahasiswa Indonesia",
    template: "%s | Pandu",
  },
  description:
    "Pandu membantu mahasiswa Indonesia mencari beasiswa yang cocok, merapikan berkas, dan memantau jadwal pendaftaran.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Pandu",
    title: "Pandu: Asisten Beasiswa Mahasiswa Indonesia",
    description:
      "Pandu membantu mahasiswa Indonesia mencari beasiswa yang cocok, merapikan berkas, dan memantau jadwal pendaftaran.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
