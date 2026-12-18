import "./globals.css";
import { BloodProvider } from "@/context/BloodContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Toast from "@/components/Toast";

export const metadata = {
  title: "FirstDrop — Voluntary Emergency Blood Coordination",
  description:
    "Verified hospital blood requests, smart donor eligibility matching, and WhatsApp forward cleanup — without spam or paid donation middlemen.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <BloodProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
          <Footer />
          <Toast />
        </BloodProvider>
      </body>
    </html>
  );
}
