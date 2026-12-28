import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Plane } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";

// Same background + flying plane as the Home page. Every page uses this.
export default function PageLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#e8f0ff] via-white to-[#f3f7ff] text-slate-900">
      {/* soft blue blobs behind the glass */}
      <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-blue-300/40 blur-3xl sm:h-96 sm:w-96" />
      <div className="pointer-events-none absolute -right-24 top-[30rem] h-72 w-72 rounded-full bg-sky-200/60 blur-3xl sm:h-96 sm:w-96" />

      {/* flying plane */}
      <motion.div
        className="pointer-events-none absolute left-0 top-24 z-10 flex items-center sm:top-28"
        initial={{ x: "-20vw" }}
        animate={{ x: "110vw", y: [0, -25, 0, 25, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
      >
        <div className="h-px w-32 bg-gradient-to-r from-transparent to-blue-500" />
        <Plane className="h-9 w-9 rotate-45 text-blue-600" />
      </motion.div>

      <Navbar />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
      >
        {children}
      </motion.div>

      <Footer />
    </main>
  );
}
