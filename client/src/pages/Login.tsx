import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { signInWithPopup } from "firebase/auth";
import { motion } from "motion/react";
import { FcGoogle } from "react-icons/fc";
import { Plane, Sparkles, Wallet, Map, LoaderCircle, ArrowRight } from "lucide-react";
import type { AppDispatch } from "../redux/store";
import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import { auth, provider } from "../lib/firebase";
import api from "../lib/axios";
import { setUser } from "@/redux/authSlice";
import tripIcon from "../assets/icon.png";
import { FaCoins } from "react-icons/fa";
import { APP_NAME } from "@/lib/helpers";

const features = [
    { icon: Sparkles, title: "AI Itineraries" },
    { icon: Wallet, title: "Smart Budget" },
    { icon: Map, title: "Easy Routes" },
];

// Thin grid lines (like the reference image)
const verticalLines = ["15%", "50%", "85%"];
const horizontalLines = ["25%", "75%"];

export default function Login() {
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleGoogleLogin = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await signInWithPopup(auth, provider);
            const firebaseToken = await result.user.getIdToken();
            const { data } = await api.post("/api/auth/google", { firebaseToken });

            dispatch(setUser(data.user));
            navigate("/home", { replace: true });
        } catch (err) {
            if (isAxiosError(err)) {
                console.error(err.response?.data || err.message);

                setError(
                    err.response?.data?.message ||
                    "Google login failed. Please try again."
                );
            } else {
                setError("Google login failed. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#e8f0ff] via-white to-[#f3f7ff] p-4 text-slate-900">
            {/* Soft blue blobs */}
            <motion.div
                className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-blue-300/40 blur-3xl sm:h-96 sm:w-96"
                animate={{ y: [0, 50, 0], x: [0, 30, 0] }}
                transition={{ duration: 8, repeat: Infinity }}
            />
            <motion.div
                className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-sky-200/60 blur-3xl sm:h-96 sm:w-96"
                animate={{ y: [0, -50, 0], x: [0, -30, 0] }}
                transition={{ duration: 9, repeat: Infinity }}
            />

            {/* Grid lines that draw themselves */}
            {verticalLines.map((left, i) => (
                <motion.div
                    key={left}
                    className="absolute top-0 h-full w-px origin-top bg-blue-300/40"
                    style={{ left }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 1.2, delay: i * 0.2 }}
                />
            ))}
            {horizontalLines.map((top, i) => (
                <motion.div
                    key={top}
                    className="absolute left-0 h-px w-full origin-left bg-blue-300/40"
                    style={{ top }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 1.2, delay: i * 0.2 }}
                />
            ))}

            {/* Small tech text */}
            <p className="absolute left-[16%] top-[26%] hidden text-sm tracking-[0.6em] text-blue-700/50 sm:block">
                {APP_NAME}
            </p>

            {/* Flying airplane */}
            <motion.div
                className="absolute left-0 top-[25%] flex -translate-y-1/2 items-center"
                initial={{ x: "-20vw" }}
                animate={{ x: "110vw", y: [0, -25, 0, 25, 0] }}
                transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
            >
                <div className="h-px w-32 bg-gradient-to-r from-transparent to-blue-500" />
                <Plane className="h-9 w-9 rotate-45 text-blue-600" />
            </motion.div>

            {/* Login card */}
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative w-full max-w-md"
            >
                <Card className="rounded-3xl border-white/80 bg-white/55 text-slate-900 shadow-[0_8px_30px_rgba(37,99,235,0.08)] backdrop-blur-xl">
                    <CardContent className="space-y-6 p-6 text-center sm:p-8">
                        <motion.img
                            src={tripIcon}
                            alt="TripGenie AI"
                            className="mx-auto h-16 w-16 object-contain"
                            animate={{ y: [0, -8, 0] }}
                            transition={{ duration: 3, repeat: Infinity }}
                        />

                        <Badge className="gap-1 border-blue-200 bg-white/70 text-blue-700">
                            <Sparkles className="h-3 w-3" /> Your next adventure starts here
                        </Badge>

                        <div>
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                Travel more.
                                <br />
                                <span className="text-blue-600">Plan less.</span>
                            </h1>
                            <p className="mt-3 text-sm text-slate-600">
                                {APP_NAME} creates personalized trips based on your interests, dates and budget.
                            </p>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                            {features.map(({ icon: Icon, title }) => (
                                <div key={title} className="rounded-xl border border-white/80 bg-white/60 p-3">
                                    <Icon className="mx-auto mb-1 h-5 w-5 text-blue-600" />
                                    <p className="text-xs text-slate-700">{title}</p>
                                </div>
                            ))}
                        </div>

                        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                            <Button
                                onClick={handleGoogleLogin}
                                disabled={loading}
                                className="h-12 w-full gap-3 rounded-xl bg-blue-600 text-base font-semibold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700"
                            >
                                {loading ? (
                                    <LoaderCircle className="h-5 w-5 animate-spin" />
                                ) : (
                                    <span className="rounded-full bg-white p-1">
                                        <FcGoogle className="h-4 w-4" />
                                    </span>
                                )}
                                {loading ? "Signing in..." : "Continue with Google"}
                                {!loading && <ArrowRight className="h-4 w-4" />}
                            </Button>
                        </motion.div>

                        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

                        <p className=" flex item-center justify-center gap-1.5  rounded-xl border border-blue-200 bg-white/60 py-2 text-sm text-blue-700">
                            <FaCoins /> Get <b>150 Free Trip Coins</b> on signup
                        </p>
                    </CardContent>
                </Card>
            </motion.div>
        </main>
    );
}