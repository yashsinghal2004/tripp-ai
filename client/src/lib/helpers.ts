// Change this one line to rename the app everywhere (e.g. "TrippAI")
export const APP_NAME = "Tripp.AI";

// One glass style reused everywhere (same as Home page)
export const glass =
  "border border-white/80 bg-white/55 backdrop-blur-xl shadow-[0_8px_30px_rgba(37,99,235,0.08)]";

// 38000 -> ₹38,000
export const money = (n: number) => "₹" + n.toLocaleString("en-IN");

// "2026-12-20" -> "20 Dec 2026"
export const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
