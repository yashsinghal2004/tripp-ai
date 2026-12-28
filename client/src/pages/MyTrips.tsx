import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion } from "motion/react";

import {
  Bookmark,
  Search,
  Plus,
  CalendarDays,
  ArrowRight,
  Trash2,
  SearchX,
} from "lucide-react";

import PageLayout from "@/components/PageLayout";
import Img from "@/components/img";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { glass, money, formatDate } from "@/lib/helpers";

// Axios instance
import api from "@/lib/axios";

// Types
import type { Trip } from "@/types/trip";
import type { RootState } from "@/redux/store";

const sortItems = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "budget", label: "Highest budget" },
];

export default function MyTrips() {

  const navigate = useNavigate();

  // Get logged-in user from Redux
  const { user } = useSelector(
    (state: RootState) => state.auth
  );

  const userId = user?.id;

  // Real trips from backend
  const [trips, setTrips] = useState<Trip[]>([]);

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");

  const [deleteId, setDeleteId] =
    useState<string | null>(null);

  // Fetch saved trips from backend
  useEffect(() => {

    if (!userId) {
      setTrips([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const fetchTrips = async () => {

      try {

        setLoading(true);
        setError("");
        setTrips([]);

        const response = await api.get<{
          success: boolean;
          trips: Trip[];
        }>("/api/trips", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setTrips(response.data.trips);
        }

      } catch (error) {

        if (!controller.signal.aborted) {

          console.error("Fetch trips error:", error);

          setError(
            "Failed to load trips. Please try again."
          );
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchTrips();

    // Cancel request when component unmounts
    return () => controller.abort();

  }, [userId]);

  // Search and sort saved trips
  const shown = trips

    .filter((trip) =>
      `${trip.title} ${trip.destination}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )

    .sort((a, b) => {

      if (sort === "budget") {
        return b.budget - a.budget;
      }

      if (sort === "oldest") {
        return a.createdAt.localeCompare(b.createdAt);
      }

      return b.createdAt.localeCompare(a.createdAt);
    });

  // Delete trip from database
  const confirmDelete = async () => {

    if (!deleteId || deleting) {
      return;
    }

    try {

      setDeleting(true);
      setError("");

      // Delete from backend first
      await api.delete(`/api/trips/${deleteId}`);

      // Remove from UI only after successful deletion
      setTrips((previousTrips) =>
        previousTrips.filter(
          (trip) => trip.id !== deleteId
        )
      );

      setDeleteId(null);

    } catch (error) {

      console.error("Delete trip error:", error);

      setError(
        "Failed to delete trip. Please try again."
      );

      setDeleteId(null);

    } finally {

      setDeleting(false);
    }
  };

  return (
    <PageLayout>

      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Your adventures, all in one place.
          </h1>

          <p className="mt-2 text-slate-600">
            Explore and revisit your personalized travel plans.
          </p>
        </div>

        <div className="flex items-center gap-3">

          <Badge
            variant="secondary"
            className="gap-1.5 px-3 py-2"
          >
            <Bookmark className="h-4 w-4" />

            Saved trips: {trips.length}
          </Badge>

          <Button
            onClick={() => navigate("/plan-trip")}
            className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />

            Plan New Trip
          </Button>

        </div>
      </div>

      {/* Search and sort */}
      <div
        className={`mt-6 flex flex-col gap-3 rounded-2xl p-3 sm:flex-row ${glass}`}
      >

        <div className="relative flex-1">

          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />

          <Input
            className="bg-white/70 pl-9"
            placeholder="Search trip title or destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

        </div>

        <Select
          value={sort}
          items={sortItems}
          onValueChange={(v) =>
            setSort(v ?? "newest")
          }
        >

          <SelectTrigger className="w-full bg-white/70 sm:w-44">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>

            <SelectItem value="newest">
              Newest first
            </SelectItem>

            <SelectItem value="oldest">
              Oldest first
            </SelectItem>

            <SelectItem value="budget">
              Highest budget
            </SelectItem>

          </SelectContent>
        </Select>

      </div>

      {/* API error */}
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {[1, 2, 3].map((n) => (

            <div
              key={n}
              className={`space-y-3 rounded-2xl p-3 ${glass}`}
            >

              <Skeleton className="h-44 w-full rounded-xl" />

              <Skeleton className="h-5 w-2/3" />

              <Skeleton className="h-16 w-full" />

            </div>
          ))}

        </div>
      )}

      {/* Empty state */}
      {!loading && !error && shown.length === 0 && (

        <div
          className={`mt-6 flex flex-col items-center rounded-3xl px-6 py-14 text-center ${glass}`}
        >

          <SearchX className="h-10 w-10 text-blue-500" />

          <h2 className="mt-3 text-xl font-semibold">

            {trips.length === 0
              ? "No trips yet"
              : "No trips found"}

          </h2>

          <p className="mt-1 text-sm text-slate-600">

            {trips.length === 0
              ? "Plan your first trip with AI."
              : "Nothing matches your search."}

          </p>

          <Button
            className="mt-5 bg-blue-600 text-white hover:bg-blue-700"
            onClick={() =>
              trips.length === 0
                ? navigate("/plan-trip")
                : setSearch("")
            }
          >

            {trips.length === 0
              ? "Plan a trip"
              : "Reset search"}

          </Button>

        </div>
      )}

      {/* Saved trip cards */}
      {!loading && (

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {shown.map((trip, i) => (

            <motion.div
              key={trip.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={`overflow-hidden rounded-2xl transition hover:-translate-y-1 ${glass}`}
            >

              {/* Cover image */}
              <div className="relative">

                <Img
                  src={trip.coverImage}
                  className="h-44 w-full"
                />

                <Badge className="absolute left-3 top-3 bg-sky-500 text-white">
                  {trip.days} Days
                </Badge>

                <Badge className="absolute right-3 top-3 bg-white text-slate-900">
                  {money(trip.budget)}
                </Badge>

              </div>

              {/* Trip details */}
              <div className="space-y-3 p-4">

                <div className="flex items-start justify-between gap-2">

                  <div>

                    <h3 className="text-lg font-semibold">
                      {trip.title}
                    </h3>

                    <p className="text-xs text-slate-500">
                      {trip.origin} → {trip.destination}
                    </p>

                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete trip"
                    disabled={deleting}
                    onClick={() => setDeleteId(trip.id)}
                  >

                    <Trash2 className="h-4 w-4 text-red-500" />

                  </Button>

                </div>

                {/* Trip dates */}
                <p className="flex items-center gap-1.5 text-sm text-slate-600">

                  <CalendarDays className="h-4 w-4" />

                  {formatDate(trip.startDate)}
                  {" - "}
                  {formatDate(trip.endDate)}

                </p>

                {/* Travellers and expenses */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/70 p-3 text-sm">

                  <div>

                    <p className="text-xs text-slate-500">
                      Travellers
                    </p>

                    <p className="font-medium">
                      {trip.travellers}
                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-slate-500">
                      Est. expenses
                    </p>

                    <p className="font-medium text-blue-700">
                      {money(trip.estimated)}
                    </p>

                  </div>

                </div>

                {/* View trip */}
                <div className="flex items-center justify-between">

                  <span className="text-xs text-slate-500">

                    Created {formatDate(trip.createdAt)}

                  </span>

                  <Button
                    size="sm"
                    onClick={() => navigate(`/trip/${trip.id}`)}
                    className="gap-1 bg-blue-600 text-white hover:bg-blue-700"
                  >

                    View Trip

                    <ArrowRight className="h-3.5 w-3.5" />

                  </Button>

                </div>

              </div>

            </motion.div>
          ))}

        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteId !== null}
        onOpenChange={(open) => {

          if (!open && !deleting) {
            setDeleteId(null);
          }

        }}
      >

        <DialogContent className="max-w-sm">

          <DialogHeader>

            <DialogTitle>
              Delete trip?
            </DialogTitle>

            <DialogDescription>
              This saved itinerary will be removed.
              This action cannot be undone.
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>

            <Button
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteId(null)}
            >
              Cancel
            </Button>

            <Button
              variant="destructive"
              disabled={deleting}
              onClick={confirmDelete}
            >

              {deleting ? "Deleting..." : "Delete"}

            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </PageLayout>
  );
}