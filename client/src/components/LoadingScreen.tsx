import { motion } from "motion/react";
import { Plane } from "lucide-react";
import { APP_NAME } from "@/lib/helpers";

const LoadingScreen = () => {
  

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-5 overflow-hidden bg-gradient-to-b from-[#e8f0ff] via-white to-[#f3f7ff] text-slate-900">
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-blue-300/40 blur-3xl" />

      {/* plane going round a dashed circle */}
      <motion.div
        className="relative flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-blue-400"
        animate={{ rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
      >
        <Plane className="absolute -top-3 h-6 w-6 rotate-45 text-blue-600" />
      </motion.div>

      <div className="relative text-center">
        <h1 className="text-xl font-semibold">{APP_NAME}</h1>
        <motion.p
          className="mt-1 text-sm text-slate-500"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          Loading your trips...
        </motion.p>
      </div>
    </div>
  );
};

export default LoadingScreen;