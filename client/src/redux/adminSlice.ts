import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { TravelPackage } from "@/types/trip";
import { logoutUser } from "./authSlice";

export type AdminUser = { id: string; name: string | null; email: string; role: "USER" | "ADMIN"; tripCoins: number; createdAt: string };
export type Person = { name: string | null; email: string };
export type AdminTrip = { id: string; title: string; origin: string; destination: string; startDate: string; endDate: string; travellers: number; budget: number; createdAt: string; user: Person };
export type AdminPayment = { id: string; amount: number; paymentAmount: number | null; paymentStatus: string | null; razorpayOrderId: string | null; razorpayPaymentId: string | null; createdAt: string; user: Person };
export type Stats = { totalUsers: number; totalTrips: number; totalRevenue: number; activePackages: number; totalPurchasedCoins: number; totalConsumedCoins: number };
export type Monthly = { key: string; month: string; users: number; trips: number; revenue: number };
export type Pagination = { page: number; limit: number; total: number; totalPages: number };

type UsersPage = { users: AdminUser[]; pagination: Pagination };
type TripsPage = { trips: AdminTrip[]; pagination: Pagination };
type PaymentsPage = { payments: AdminPayment[]; pagination: Pagination };

const initialState = {
  packages: null as TravelPackage[] | null,
  stats: null as Stats | null,
  charts: null as Monthly[] | null,
  users: {} as Record<number, UsersPage>,
  trips: {} as Record<number, TripsPage>,
  payments: {} as Record<number, PaymentsPage>,
};

const adminSlice = createSlice({
  name: "admin",
  initialState,
  reducers: {
    setPackages(state, action: PayloadAction<TravelPackage[]>) {
      state.packages = action.payload;
    },
    setStats(state, action: PayloadAction<Stats>) {
      state.stats = action.payload;
    },
    setCharts(state, action: PayloadAction<Monthly[]>) {
      state.charts = action.payload;
    },
    setUsersPage(state, action: PayloadAction<{ page: number; data: UsersPage }>) {
      state.users[action.payload.page] = action.payload.data;
    },
    setTripsPage(state, action: PayloadAction<{ page: number; data: TripsPage }>) {
      state.trips[action.payload.page] = action.payload.data;
    },
    setPaymentsPage(state, action: PayloadAction<{ page: number; data: PaymentsPage }>) {
      state.payments[action.payload.page] = action.payload.data;
    },
    addPackage(state, action: PayloadAction<TravelPackage>) {
      state.packages?.unshift(action.payload);
      state.stats = null;
    },
    updatePackage(state, action: PayloadAction<TravelPackage>) {
      const index = state.packages?.findIndex(p => p.id === action.payload.id) ?? -1;
      if (state.packages && index !== -1) state.packages[index] = action.payload;
      state.stats = null;
    },
    removePackage(state, action: PayloadAction<string>) {
      if (state.packages) state.packages = state.packages.filter(p => p.id !== action.payload);
      state.stats = null;
    },
    clearAdminData() { return initialState; },
  },
  extraReducers: builder => {
    builder.addCase(logoutUser, () => initialState);
  },
});

export const { setPackages, setStats, setCharts, setUsersPage, setTripsPage,
  setPaymentsPage, addPackage, updatePackage, removePackage, clearAdminData } = adminSlice.actions;
export default adminSlice.reducer;
