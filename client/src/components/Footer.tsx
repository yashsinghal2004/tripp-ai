import { useNavigate } from "react-router-dom";
import { FaYoutube, FaInstagram } from "react-icons/fa";
import { Mail } from "lucide-react";
import { APP_NAME } from "@/lib/helpers";
import logo from "../assets/icon.png";

export default function Footer() {
  const navigate = useNavigate();

  return (
    <footer className="relative border-t border-white/80 bg-white/50 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-600 sm:px-6 md:flex-row">
        <div className="flex items-center gap-2">
          <img src={logo} alt={APP_NAME} className="h-7 w-7 object-contain" />
          <span>© {new Date().getFullYear()} {APP_NAME}</span>
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          <button onClick={() => navigate("/plan-trip")} className="hover:text-slate-900">Plan a trip</button>
          <button onClick={() => navigate("/trips")} className="hover:text-slate-900">My trips</button>
          <button onClick={() => navigate("/home")} className="hover:text-slate-900">Home</button>
        </div>
        <div className="flex items-center gap-4 text-lg">
          <a href="#" aria-label="YouTube" className="hover:text-blue-600"><FaYoutube /></a>
          <a href="#" aria-label="Email" className="hover:text-blue-600"><Mail className="h-[18px] w-[18px]" /></a>
          <a href="#" aria-label="Instagram" className="hover:text-blue-600"><FaInstagram /></a>
        </div>
      </div>
    </footer>
  );
}
