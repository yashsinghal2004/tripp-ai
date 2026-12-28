import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

interface User {
  id: string;
  name: string | null;
  email: string;
  photoUrl: string | null;
  role: "USER" | "ADMIN";
  tripCoins: number;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  loading: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.loading = false;
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },

    logoutUser: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.loading = false;
    },

    updateTripCoins: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.tripCoins = action.payload;
      }
    },
  },
});

export const {
  setUser,
  setLoading,
  logoutUser,
  updateTripCoins,
} = authSlice.actions;

export default authSlice.reducer;