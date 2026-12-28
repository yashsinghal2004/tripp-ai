import { Link } from "react-router-dom";
import { Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "motion/react";
// same glass style as the home page
const glass = "border border-white/80 bg-white/55 backdrop-blur-xl shadow-[0_8px_30px_rgba(37,99,235,0.08)]";

const NotFound = () => {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#e8f0ff] via-white to-[#f3f7ff] p-4 text-slate-900">
       <motion.div
        className="absolute left-0 top-[15%] flex -translate-y-1/2 items-center"
        initial={{ x: "-20vw" }}
        animate={{ x: "110vw", y: [0, -25, 0, 25, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
      >
        <div className="h-px w-32 bg-gradient-to-r from-transparent to-blue-500" />
        <Plane className="h-9 w-9 rotate-45 text-blue-600" />
      </motion.div>
      <div className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-blue-300/40 blur-3xl sm:h-96 sm:w-96" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-sky-200/60 blur-3xl sm:h-96 sm:w-96" />

      <div className={`relative w-full max-w-md rounded-3xl p-8 text-center sm:p-10 ${glass}`}>
       

        <h1 className="mt-4 bg-gradient-to-r from-blue-600 to-sky-500 bg-clip-text text-7xl font-bold text-transparent sm:text-8xl">
          404
        </h1>

        <p className="mt-3 text-lg font-semibold">This page took a wrong turn.</p>
        <p className="mt-1 text-sm text-slate-600">
          The link may be broken, or the page doesn't exist anymore.
        </p>

        <Button  className="mt-6 h-11 rounded-xl bg-blue-600 px-6 text-white shadow-md shadow-blue-600/20 hover:bg-blue-700">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    </main>
  );
};

export default NotFound;