import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaCoins } from "react-icons/fa";
import type { RootState, AppDispatch } from "../redux/store";
import api from "../lib/axios";
import { logoutUser } from "@/redux/authSlice";
import { APP_NAME } from "@/lib/helpers";
import TransactionHistory from "./TransactionHistory";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import logo from "../assets/icon.png";

export default function Navbar() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");
      await api.post("/api/auth/logout");
      dispatch(logoutUser());
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Couldn't log out, try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/80 bg-white/60 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button onClick={() => navigate("/home")} className="flex items-center gap-2">
          <img src={logo} alt={APP_NAME} className="h-8 w-8 object-contain" />
          <span className="text-lg font-semibold">{APP_NAME}</span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => navigate("/home#coins")}
            className="flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/70 px-3 py-1 text-sm text-blue-700 hover:bg-white"
          >
            <FaCoins className="text-xs" />
            {user?.tripCoins ?? 0}
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 outline-none">
              <Avatar className="size-8">
                <AvatarImage src={user?.photoUrl ?? undefined} alt={user?.name || "User"} referrerPolicy="no-referrer" className="size-full object-cover" />
                <AvatarFallback className="bg-blue-600 text-white">{user?.name?.charAt(0)?.toUpperCase() || "U"}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-28 truncate text-sm lg:block">{user?.name}</span>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-44">
              {user?.role === "ADMIN" && <DropdownMenuItem onClick={() => navigate("/admin")}>Admin Dashboard</DropdownMenuItem>}
              <DropdownMenuItem onClick={() => navigate("/trips")}>Previous trips</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/plan-trip")}>Plan a trip</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/home#coins")}>Buy coins</DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setHistoryOpen(true)}
                className="cursor-pointer"
              >
                Transaction History
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setShowLogout(true)} className="text-red-600 focus:text-red-600">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <TransactionHistory
  open={historyOpen}
  onOpenChange={setHistoryOpen}
/>
        </div>
      </nav>

      <Dialog open={showLogout} onOpenChange={setShowLogout}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Log out?</DialogTitle>
            <DialogDescription>You'll need to sign in again next time.</DialogDescription>
          </DialogHeader>
          {logoutError && <p className="text-sm text-red-600" role="alert">{logoutError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLogout(false)} disabled={loggingOut}>Cancel</Button>
            <Button variant="destructive" onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? "Logging out..." : "Log out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}
