import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import api from "./lib/axios";
import type { RootState, AppDispatch } from "./redux/store";
import Admin from "./pages/Admin";
import AdminRoute from "./components/AdminRoute";
import Login from "./pages/Login";
import Home from "./pages/Home";
import PlanTrip from "./pages/PlanTrip";
import TripOverview from "./pages/TripOverview";
import MyTrips from "./pages/MyTrips";
import NotFound from "./pages/NotFound";

import ProtectedRoute from "./components/ProtectedRoute";
import LoadingScreen from "./components/LoadingScreen";
import { setUser } from "./redux/authSlice";

function AppRoutes() {
  const dispatch = useDispatch<AppDispatch>();

  const { isAuthenticated, loading } = useSelector(
    (state: RootState) => state.auth
  );
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await api.get("/api/auth/me");
        dispatch(setUser(data.user));
      } catch {
        dispatch(setUser(null));
      }
    };

    checkAuth();
  }, [dispatch]);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      {/* Public Route */}
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to="/home" replace />
          ) : (
            <Login />
          )
        }
      />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/home" element={<Home />} />
        <Route path="/plan-trip" element={<PlanTrip />} />
        <Route path="/trips" element={<MyTrips />} />
        <Route path="/trip/:id" element={<TripOverview />} />

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>

      {/* Default Route */}
      <Route
        path="/"
        element={
          <Navigate
            to={isAuthenticated ? "/home" : "/login"}
            replace
          />
        }
      />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;