import { useNavigate } from "react-router-dom";
import { FaGithub } from "react-icons/fa";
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
        <a
          href="https://github.com/yashsinghal2004/tripp-ai"
          target="_blank"
          rel="noreferrer"
          aria-label="Source code on GitHub"
          className="text-lg hover:text-blue-600"
        >
          <FaGithub />
        </a>
      </div>
    </footer>
  );
}
