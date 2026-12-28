import { useState } from "react";
import type { ReactNode } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaCoins } from "react-icons/fa";
import {
  ArrowLeft, Sparkles, Navigation, MapPin, CalendarDays, Users, Wallet, Briefcase, LayoutGrid, PenLine,
  Minus, Plus, PiggyBank, Star, Gem, Umbrella, Mountain, Compass, Leaf, Utensils, ShoppingBag, Landmark,
  Palette, Flower2, Moon, Plane,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { RootState } from "../redux/store";
import axios from "axios";
import api from "@/lib/axios";
import type { Trip } from "@/types/trip";
import { useDispatch } from "react-redux";
import type { AppDispatch } from "@/redux/store";
import { updateTripCoins } from "@/redux/authSlice";

import PageLayout from "@/components/PageLayout";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { glass, money, formatDate } from "@/lib/helpers";
import GenerationLoading from "@/components/GenerationLoading";

const COINS_NEEDED = 50; // later this should come from the backend

const styles: { name: string; icon: LucideIcon }[] = [
  { name: "Budget", icon: PiggyBank },
  { name: "Comfortable", icon: Star },
  { name: "Luxury", icon: Gem },
];

const interestList: { name: string; icon: LucideIcon }[] = [
  { name: "Beaches", icon: Umbrella },
  { name: "Mountains", icon: Mountain },
  { name: "Adventure", icon: Compass },
  { name: "Nature", icon: Leaf },
  { name: "Food", icon: Utensils },
  { name: "Shopping", icon: ShoppingBag },
  { name: "History", icon: Landmark },
  { name: "Culture", icon: Palette },
  { name: "Relaxation", icon: Flower2 },
  { name: "Nightlife", icon: Moon },
];

// Local calendar date, a number of days from today, as YYYY-MM-DD
const dateFromToday = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

// Small helper so every form section looks the same
function Section({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="h-5 w-5 text-blue-600" /> {title}
      </h2>
      {children}
    </div>
  );
}

export default function PlanTrip() {
  const navigate = useNavigate();
const { user } = useSelector(
  (state: RootState) => state.auth
);
const dispatch = useDispatch<AppDispatch>();
const tripCoins = user?.tripCoins ?? 0;

  // all form values live in one state object
  const [form, setForm] = useState({
    origin: "Delhi",
    destination: "Goa",
    startDate: dateFromToday(14),
    endDate: dateFromToday(18),
    travellers: 4,
    budget: 40000,
    style: "Comfortable",
    interests: ["Beaches", "Nature", "Food"],
    notes: "",
  });
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);

  const update = (key: string, value: string | number | string[]) => setForm({ ...form, [key]: value });

  const toggleInterest = (name: string) =>
    update("interests", form.interests.includes(name) ? form.interests.filter((i) => i !== name) : [...form.interests, name]);

  // nights = difference between dates, days = nights + 1
  const nights = Math.round((new Date(form.endDate).getTime() - new Date(form.startDate).getTime()) / 86400000);
  const days = nights + 1;
  const perPerson = form.travellers > 0 ? Math.round(form.budget / form.travellers) : 0;

  const handleGenerate = async () => {
  if (generating) return;

  if (!user) {
    return setError("Please login first.");
  }

  if (!form.origin.trim() || !form.destination.trim()) {
    return setError("Please enter origin and destination.");
  }

  if (isNaN(nights) || nights < 0) {
    return setError("End date cannot be before start date.");
  }

  if (form.startDate < dateFromToday(0)) {
    return setError("Start date cannot be in the past.");
  }

  if (days > 10) {
    return setError("Trips can be at most 10 days.");
  }

  if (form.travellers < 1 || form.travellers > 20) {
    return setError("Travellers must be between 1 and 20.");
  }

  if (form.notes.length > 500) {
    return setError("Additional preferences can be at most 500 characters.");
  }

  if (form.budget <= 0) {
    return setError("Budget must be more than 0.");
  }

  if (tripCoins < COINS_NEEDED) {
    return setError(
      "Not enough Trip Coins. Please buy more coins."
    );
  }

  try {
    setError("");
    setGenerating(true);

    // Call backend API
    const response = await api.post<{
  success: boolean;
  message: string;
  trip: Trip & { tripCoins: number };
}>("/api/trips/generate", form);

// Update Redux coin balance
dispatch(updateTripCoins(response.data.trip.tripCoins));

// Navigate to generated trip
navigate(`/trip/${response.data.trip.id}`);

  } catch (error) {
    console.error("Trip generation failed:", error);

    if (axios.isAxiosError(error)) {
      setError(
        error.response?.data?.message ||
        "Failed to generate trip. Please try again."
      );
    } else {
      setError("Something went wrong.");
    }

  } finally {
    setGenerating(false);
  }
};

  if (generating) {
  return <GenerationLoading />;
}

  return (
    <PageLayout>
      <button onClick={() => navigate("/home")} className="flex items-center gap-1 text-sm text-blue-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </button>

      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/70 px-3 py-1 text-xs font-medium text-blue-700">
        <Sparkles className="h-3.5 w-3.5" /> AI-Powered Travel Planning
      </span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Let's plan your next adventure.</h1>
      <p className="mt-2 text-slate-600">Tell us a little about your trip and we'll take care of the planning.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        {/* ---------- Form ---------- */}
        <div className={`space-y-8 rounded-3xl p-5 sm:p-8 ${glass}`}>
          <Section icon={Navigation} title="1. Where are you going?">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="origin">Origin city</Label>
                <div className="relative">
                  <Plane className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input id="origin" className="bg-white/70 pl-9" value={form.origin} onChange={(e) => update("origin", e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="destination">Destination</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input id="destination" className="bg-white/70 pl-9" value={form.destination} onChange={(e) => update("destination", e.target.value)} />
                </div>
              </div>
            </div>
          </Section>

          <Section icon={CalendarDays} title="2. When are you travelling?">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="start">Start date</Label>
                <Input id="start" type="date" min={dateFromToday(0)} className="bg-white/70" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end">End date</Label>
                <Input id="end" type="date" min={form.startDate} className="bg-white/70" value={form.endDate} onChange={(e) => update("endDate", e.target.value)} />
              </div>
              <div className="flex flex-col justify-center rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2 text-sm text-blue-700">
                <span className="text-xs">Duration</span>
                <span className="font-semibold">{nights >= 0 ? `${days} Days / ${nights} Nights` : "Check dates"}</span>
              </div>
            </div>
          </Section>

          <Section icon={Users} title="3. Who is travelling?">
            <div className="flex items-center justify-between rounded-xl border bg-white/70 p-4">
              <div>
                <p className="font-medium">Travellers</p>
                <p className="text-sm text-slate-500">Adults & children combined</p>
              </div>
              <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="rounded-full" onClick={() => update("travellers", Math.max(1, form.travellers - 1))}>
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-6 text-center font-semibold">{form.travellers}</span>
                <Button variant="outline" size="icon" className="rounded-full" onClick={() => update("travellers", form.travellers + 1)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Section>

          <Section icon={Wallet} title="4. What's your budget?">
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-500">₹</span>
              <Input type="number" className="bg-white/70 pl-7" value={form.budget} onChange={(e) => update("budget", Number(e.target.value))} />
              <span className="absolute right-3 top-2 text-sm text-slate-500">INR total</span>
            </div>
            <Slider min={5000} max={200000} step={1000} value={[form.budget]} onValueChange={(v) => update("budget", typeof v === "number" ? v : v[0])} />
            <p className="text-xs text-slate-500">Estimated per person: {money(perPerson)}</p>
          </Section>

          <Section icon={Briefcase} title="5. Travel style">
            <div className="grid grid-cols-3 gap-3">
              {styles.map(({ name, icon: Icon }) => (
                <button
                  key={name}
                  onClick={() => update("style", name)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm transition ${
                    form.style === name ? "border-blue-600 bg-blue-50 font-semibold text-blue-700" : "border-slate-200 bg-white/70 hover:border-blue-300"
                  }`}
                >
                  <Icon className="h-5 w-5" /> {name}
                </button>
              ))}
            </div>
          </Section>

          <Section icon={LayoutGrid} title="6. Interests">
            <div className="flex flex-wrap gap-2">
              {interestList.map(({ name, icon: Icon }) => (
                <button
                  key={name}
                  onClick={() => toggleInterest(name)}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition ${
                    form.interests.includes(name) ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white/70 hover:border-blue-300"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {name}
                </button>
              ))}
            </div>
          </Section>

          <Section icon={PenLine} title="7. Additional preferences">
            <Textarea
              rows={4}
              className="bg-white/70"
              placeholder="Tell us about special requirements, places you want to visit or things you'd like to avoid."
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </Section>
        </div>

        {/* ---------- Summary ---------- */}
        <aside className={`h-fit space-y-5 rounded-3xl p-5 lg:sticky lg:top-24 ${glass}`}>
          <div className="relative flex h-36 items-end overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 p-4 text-white">
            <Plane className="absolute right-4 top-4 h-12 w-12 rotate-45 opacity-30" />
            <div>
              <p className="text-xs uppercase tracking-wide text-blue-100">Destination preview</p>
              <p className="text-2xl font-bold">{form.destination || "Your destination"}</p>
            </div>
          </div>

          <dl className="space-y-2.5 text-sm">
            {[
              ["Route", `${form.origin || "-"} → ${form.destination || "-"}`],
              ["Dates", nights >= 0 ? `${formatDate(form.startDate)} - ${formatDate(form.endDate)}` : "-"],
              ["Duration", nights >= 0 ? `${days}D / ${nights}N` : "-"],
              ["Travellers", String(form.travellers)],
              ["Total budget", money(form.budget)],
              ["Per person", money(perPerson)],
              ["Travel style", form.style],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex items-center justify-between rounded-xl bg-blue-50/80 p-3 text-sm">
            <div>
              <p className="flex items-center gap-1.5 font-medium"><FaCoins className="text-blue-600" /> Balance: {tripCoins}</p>
              <p className="text-xs text-slate-500">{COINS_NEEDED} coins needed</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/home")}>Buy more</Button>
          </div>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <Button onClick={handleGenerate} className="h-12 w-full gap-2 rounded-xl bg-blue-600 text-base text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700">
            <Sparkles className="h-4 w-4" /> Generate My Trip
          </Button>
          <p className="text-center text-xs text-slate-500">Usually takes under a minute.</p>
        </aside>
      </div>
    </PageLayout>
  );
}