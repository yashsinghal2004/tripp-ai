import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
  LayoutDashboard, Map, Users, Luggage, Wallet, ArrowLeft, Plus, Search, Eye, Pencil, Ban, CircleCheck,
  Trash2, UserRound, TrendingUp, IndianRupee, Package, Coins,
  RefreshCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import PageLayout from "@/components/PageLayout";
import Img from "@/components/img";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { setPackages, setStats, setCharts, setUsersPage, setTripsPage, setPaymentsPage, addPackage, updatePackage, removePackage } from "@/redux/adminSlice";
import api from "@/lib/axios";
import axios from "axios";
import type { TravelPackage } from "@/types/trip";
import { glass, money, formatDate } from "@/lib/helpers";

const errorMessage = (error: unknown) => axios.isAxiosError(error)
  ? error.response?.data?.message || "Request failed. Please try again."
  : "Something went wrong. Please try again.";

const menu: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "packages", label: "Travel Guide Plans", icon: Map },
  { id: "users", label: "Users", icon: Users },
  { id: "trips", label: "Generated Trips", icon: Luggage },
  { id: "payments", label: "Payments", icon: Wallet },
];

// empty form for "Add package"
const emptyForm = {
  title: "", description: "", origin: "", destination: "", days: "3", nights: "2",
  minTravellers: "1", maxTravellers: "10", price: "", pricingType: "PER_PERSON",
  inclusions: "", exclusions: "", contactName: "", contactPhone: "",
};
type StringField = keyof typeof emptyForm;

// labels shown inside the Select boxes
const statusItems = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
const pricingItems = [
  { value: "PER_PERSON", label: "Per person" },
  { value: "FIXED_GROUP", label: "Fixed group" },
];

// One simple table used for every list in the admin panel
function SimpleTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className={`rounded-2xl ${glass}`}>
      <Table>
        <TableHeader>
          <TableRow>{head.map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && <TableRow><TableCell colSpan={head.length} className="py-8 text-center text-slate-500">No records found.</TableCell></TableRow>}
          {rows.map((row, i) => (
            <TableRow key={i}>{row.map((cell, j) => <TableCell key={j}>{cell}</TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const statusColor = (s: string) =>
  s === "SUCCESS" || s === "Active" ? "bg-emerald-100 text-emerald-700" : s === "PENDING" ? "bg-amber-100 text-amber-700" : "bg-slate-200 text-slate-600";

const UserCell = ({ name, email }: { name: string | null; email?: string }) => (
  <div className="flex items-center gap-2">
    <Avatar className="size-8"><AvatarFallback className="bg-blue-600 text-white">{(name || email || "U")[0].toUpperCase()}</AvatarFallback></Avatar>
    <div>
      <p className="font-medium">{name || email || "Unknown user"}</p>
      {email && <p className="text-xs text-slate-500">{email}</p>}
    </div>
  </div>
);

export default function Admin() {
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const dispatch = useDispatch<AppDispatch>();
  const admin = useSelector((state: RootState) => state.admin);
  const [page, setPage] = useState(1);
  const pkgs = admin.packages ?? [];
  const stats = admin.stats;
  const monthly = admin.charts ?? [];
  const users = admin.users[tab === "overview" ? 1 : page]?.users ?? [];
  const trips = admin.trips[page]?.trips ?? [];
  const payments = admin.payments[tab === "overview" ? 1 : page]?.payments ?? [];
  const pagination = tab === "users" ? admin.users[page]?.pagination :
    tab === "trips" ? admin.trips[page]?.pagination :
    tab === "payments" ? admin.payments[page]?.pagination : null;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  // Fetch only when data is missing, or when Refresh is clicked.
  const getStats = async (force = false) => {
    if (admin.stats && !force) return;
    const response = await api.get("/api/admin/stats");
    dispatch(setStats(response.data.stats));
  };
  const getCharts = async (force = false) => {
    if (admin.charts && !force) return;
    const response = await api.get("/api/admin/charts");
    dispatch(setCharts(response.data.charts));
  };
  const getPackages = async (force = false) => {
    if (admin.packages && !force) return;
    const response = await api.get("/api/admin/packages");
    dispatch(setPackages(response.data.packages));
  };
  const getUsers = async (pageNumber: number, force = false) => {
    if (admin.users[pageNumber] && !force) return;
    const response = await api.get(`/api/admin/users?page=${pageNumber}`);
    dispatch(setUsersPage({ page: pageNumber, data: response.data }));
  };
  const getTrips = async (pageNumber: number, force = false) => {
    if (admin.trips[pageNumber] && !force) return;
    const response = await api.get(`/api/admin/trips?page=${pageNumber}`);
    dispatch(setTripsPage({ page: pageNumber, data: response.data }));
  };
  const getPayments = async (pageNumber: number, force = false) => {
    if (admin.payments[pageNumber] && !force) return;
    const response = await api.get(`/api/admin/payments?page=${pageNumber}`);
    dispatch(setPaymentsPage({ page: pageNumber, data: response.data }));
  };
  const fetchData = async (force = false) => {
    setLoading(true);
    setError("");
    try {
      if (tab === "overview") {
        await getStats(force);
        await getCharts(force);
        await getUsers(1, force);
        await getPayments(1, force);
      } else if (tab === "packages") await getPackages(force);
      else if (tab === "users") await getUsers(page, force);
      else if (tab === "trips") await getTrips(page, force);
      else if (tab === "payments") await getPayments(page, force);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Fetch again only when the tab or page changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [viewing, setViewing] = useState<TravelPackage | null>(null);

  // ---- package actions ----
  const openAdd = () => {
    setEditingId(null);
    setCoverImage(null);
    setFormError("");
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (p: TravelPackage) => {
    setEditingId(p.id);
    setCoverImage(null);
    setFormError("");
    setForm({
      title: p.title, description: p.description, origin: p.origin, destination: p.destination,
      days: String(p.days), nights: String(p.nights), minTravellers: String(p.minTravellers),
      maxTravellers: String(p.maxTravellers), price: String(p.price), pricingType: p.pricingType,
      inclusions: p.inclusions.join(", "), exclusions: p.exclusions.join(", "),
      contactName: p.contactName, contactPhone: p.contactPhone,
    });
    setShowForm(true);
  };

  const savePackage = async () => {
    if (saving) return;
    setFormError("");
    if (!editingId && !coverImage) {
      setFormError("Cover image is required.");
      return;
    }
    if (coverImage && (!['image/jpeg', 'image/png', 'image/webp'].includes(coverImage.type) || coverImage.size > 5 * 1024 * 1024)) {
      setFormError("Choose a JPG, PNG or WEBP image up to 5 MB.");
      return;
    }
    const body = new FormData();
    body.append("title", form.title);
    body.append("description", form.description);
    body.append("origin", form.origin);
    body.append("destination", form.destination);
    body.append("days", form.days);
    body.append("nights", form.nights);
    body.append("minTravellers", form.minTravellers);
    body.append("maxTravellers", form.maxTravellers);
    body.append("price", form.price);
    body.append("pricingType", form.pricingType);
    body.append("contactName", form.contactName);
    body.append("contactPhone", form.contactPhone);
    body.append("inclusions", JSON.stringify(form.inclusions.split(",").map(s => s.trim()).filter(Boolean)));
    body.append("exclusions", JSON.stringify(form.exclusions.split(",").map(s => s.trim()).filter(Boolean)));
    if (coverImage) body.append("coverImage", coverImage);
    setSaving(true);
    try {
      if (editingId) {
        const response = await api.put(`/api/admin/packages/${editingId}`, body);
        dispatch(updatePackage(response.data.package));
      } else {
        const response = await api.post("/api/admin/packages", body);
        dispatch(addPackage(response.data.package));
      }
      setShowForm(false);
    } catch (error) {
      setFormError(errorMessage(error));
      console.log(error)
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id: string) => {
    const pkg = pkgs.find(p => p.id === id);
    if (!pkg || saving) return;
    setSaving(true);
    setActionError("");
    try {
      const response = await api.patch(`/api/admin/packages/${id}/status`, { isActive: !pkg.isActive });
      dispatch(updatePackage(response.data.package));
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const deletePackage = async (id: string) => {
    if (saving || !window.confirm("Delete this package?")) return;
    setSaving(true);
    setActionError("");
    try {
      await api.delete(`/api/admin/packages/${id}`);
      dispatch(removePackage(id));
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const shownPkgs = pkgs.filter(
    (p) =>
      (p.title + p.destination + p.origin).toLowerCase().includes(search.toLowerCase()) &&
      (statusFilter === "all" || (statusFilter === "active") === p.isActive)
  );

  // small helper for one text field in the form
  const field = (label: string, key: StringField, type = "text") => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  const statCards = [
    { label: "Registered users", value: stats?.totalUsers.toLocaleString("en-IN"), icon: UserRound },
    { label: "Generated trips", value: stats?.totalTrips.toLocaleString("en-IN"), icon: TrendingUp },
    { label: "Total revenue", value: money(stats?.totalRevenue ?? 0), icon: IndianRupee },
    { label: "Active packages", value: String(stats?.activePackages ?? 0), icon: Package },
    { label: "Coins purchased", value: stats?.totalPurchasedCoins.toLocaleString("en-IN"), icon: Coins },
    { label: "Coins consumed", value: stats?.totalConsumedCoins.toLocaleString("en-IN"), icon: Coins },
  ];

  return (
    <PageLayout>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        {/* ---------- Sidebar (becomes a scrolling row on mobile) ---------- */}
        <aside className={`h-fit rounded-2xl p-3 lg:sticky lg:top-24 ${glass}`}>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {menu.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                disabled={loading || saving}
                onClick={() => {
                  if (id !== tab || page !== 1) setLoading(true);
                  setPage(1);
                  setTab(id);
                  setActionError("");
                }}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
                  tab === id ? "bg-blue-600 font-medium text-white" : "text-slate-700 hover:bg-white/80"
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
            <button onClick={() => navigate("/home")} className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 lg:mt-4">
              <ArrowLeft className="h-4 w-4" /> Back to Website
            </button>
          </nav>
        </aside>

        <section className="min-w-0 space-y-6">
          <div className="flex justify-end">
            <Button variant="outline" disabled={loading || saving} onClick={() => fetchData(true)}><RefreshCw/></Button>
          </div>
          {loading && <p className="py-12 text-center text-slate-500">Loading dashboard data...</p>}
          {!loading && error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error} <Button variant="outline" onClick={() => fetchData(true)}>Retry</Button></div>}
          {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}
          {!loading && !error && <>
          {/* ---------- Overview ---------- */}
          {tab === "overview" && (
            <>
              <h1 className="text-2xl font-bold">Overview</h1>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {statCards.map(({ label, value, icon: Icon }) => (
                  <div key={label} className={`rounded-2xl p-4 ${glass}`}>
                    <div className="flex items-center justify-between text-xs text-slate-500">{label} <Icon className="h-4 w-4 text-blue-600" /></div>
                    <p className="mt-1 text-xl font-bold">{value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className={`rounded-2xl p-4 ${glass}`}>
                  <h2 className="mb-2 font-semibold">Monthly trips generated</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" /><YAxis /><Tooltip />
                        <Bar dataKey="trips" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className={`rounded-2xl p-4 ${glass}`}>
                  <h2 className="mb-2 font-semibold">Monthly revenue (₹)</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" /><YAxis /><Tooltip />
                        <Line dataKey="revenue" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className={`rounded-2xl p-4 md:col-span-2 ${glass}`}>
                  <h2 className="mb-2 font-semibold">Monthly user growth</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthly}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip />
                        <Bar dataKey="users" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <h2 className="font-semibold">Recent users</h2>
              <SimpleTable head={["User", "Role", "Joined"]} rows={users.slice(0, 4).map((u) => [<UserCell name={u.name} email={u.email} />, u.role, formatDate(u.createdAt)])} />
              <h2 className="font-semibold">Recent payments</h2>
              <SimpleTable
                head={["User", "Amount", "Coins", "Status"]}
                rows={payments.slice(0, 4).map((p) => [p.user.name || p.user.email, money((p.paymentAmount ?? 0) / 100), p.amount, <Badge className={statusColor(p.paymentStatus ?? "UNKNOWN")}>{p.paymentStatus ?? "UNKNOWN"}</Badge>])}
              />
            </>
          )}

          {/* ---------- Travel guide plans ---------- */}
          {tab === "packages" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="flex items-center gap-2 text-2xl font-bold">Travel Guide Plans <Badge variant="secondary">{pkgs.length} packages</Badge></h1>
                  <p className="text-sm text-slate-600">Manage travel packages recommended to users.</p>
                </div>
                <Button disabled={saving} onClick={openAdd} className="gap-1.5 bg-blue-600 text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> Add Travel Guide Plan</Button>
              </div>

              <div className={`flex flex-col gap-3 rounded-2xl p-3 sm:flex-row ${glass}`}>
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input className="bg-white/70 pl-9" placeholder="Search plans or destinations..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <Select value={statusFilter} items={statusItems} onValueChange={(v) => setStatusFilter(v ?? "all")}>
                  <SelectTrigger className="w-full bg-white/70 sm:w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <SimpleTable
                head={["Cover", "Package", "Route", "Duration", "Price", "Type", "Capacity", "Status", "Actions"]}
                rows={shownPkgs.map((p) => [
                  <Img src={p.coverImage} className="h-12 w-16 rounded-lg" />,
                  <span className="font-medium">{p.title}</span>,
                  `${p.origin} → ${p.destination}`,
                  `${p.days}D / ${p.nights}N`,
                  <span className="font-semibold text-blue-700">{money(p.price)}</span>,
                  p.pricingType === "PER_PERSON" ? "Per person" : "Fixed group",
                  `${p.minTravellers}-${p.maxTravellers}`,
                  <Badge className={statusColor(p.isActive ? "Active" : "Inactive")}>{p.isActive ? "Active" : "Inactive"}</Badge>,
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" aria-label="View" onClick={() => setViewing(p)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" disabled={saving} aria-label="Edit" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" disabled={saving} aria-label="Activate or deactivate" onClick={() => toggleActive(p.id)}>
                      {p.isActive ? <Ban className="h-4 w-4" /> : <CircleCheck className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" disabled={saving} aria-label="Delete" onClick={() => deletePackage(p.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                  </div>,
                ])}
              />
              {shownPkgs.length === 0 && <p className="text-center text-sm text-slate-500">No packages found.</p>}
            </>
          )}

          {/* ---------- Users ---------- */}
          {tab === "users" && (
            <>
              <h1 className="text-2xl font-bold">Users</h1>
              <SimpleTable
                head={["User", "Role", "Trip Coins", "Registered"]}
                rows={users.map((u) => [
                  <UserCell name={u.name} email={u.email} />,
                  <Badge className={u.role === "ADMIN" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}>{u.role}</Badge>,
                  u.tripCoins,
                  formatDate(u.createdAt),
                ])}
              />
            </>
          )}

          {/* ---------- Generated trips ---------- */}
          {tab === "trips" && (
            <>
              <h1 className="text-2xl font-bold">Generated Trips</h1>
              <SimpleTable
                head={["Trip", "User", "Route", "Duration", "Travellers", "Budget", "Created"]}
                rows={trips.map((t) => [
                  <span className="font-medium">{t.title}</span>,
                  t.user.name || t.user.email,
                  `${t.origin} → ${t.destination}`,
                  `${Math.round((Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000) + 1}D / ${Math.round((Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000)}N`,
                  t.travellers,
                  money(t.budget),
                  formatDate(t.createdAt),
                ])}
              />
            </>
          )}

          {/* ---------- Payments ---------- */}
          {tab === "payments" && (
            <>
              <h1 className="text-2xl font-bold">Payments</h1>
              <SimpleTable
                head={["Payment ID", "User", "Razorpay order", "Amount", "Coins", "Status", "Date"]}
                rows={payments.map((p) => [
                  p.razorpayPaymentId ?? "—", p.user.name || p.user.email, p.razorpayOrderId ?? "—", money((p.paymentAmount ?? 0) / 100), p.amount,
                  <Badge className={statusColor(p.paymentStatus ?? "UNKNOWN")}>{p.paymentStatus ?? "UNKNOWN"}</Badge>,
                  formatDate(p.createdAt),
                ])}
              />
            </>
          )}
          {pagination && ["users", "trips", "payments"].includes(tab) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-500">{pagination.total} records · Page {pagination.totalPages ? page : 0} of {pagination.totalPages}</span>
              <div className="flex gap-2">
                <Button variant="outline" disabled={page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }}>Previous</Button>
                <Button variant="outline" disabled={page >= pagination.totalPages} onClick={() => { setLoading(true); setPage(page + 1); }}>Next</Button>
              </div>
            </div>
          )}
          </>}
        </section>
      </div>

      {/* ---------- Add / Edit package popup ---------- */}
      <Dialog open={showForm} onOpenChange={(open) => { if (!saving) setShowForm(open); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit travel guide plan" : "Add travel guide plan"}</DialogTitle>
            <DialogDescription>Users with a matching trip will see this package as a recommendation.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("Package title", "title")}</div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Cover image</Label>
              <Input key={editingId ?? "new"} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setCoverImage(e.target.files?.[0] ?? null)} />
              {editingId && <p className="text-xs text-slate-500">Leave empty to keep the existing image.</p>}
            </div>
            {field("Origin", "origin")}
            {field("Destination", "destination")}
            {field("Days", "days", "number")}
            {field("Nights", "nights", "number")}
            {field("Minimum travellers", "minTravellers", "number")}
            {field("Maximum travellers", "maxTravellers", "number")}
            {field("Price (₹)", "price", "number")}
            <div className="space-y-1.5">
              <Label>Pricing type</Label>
              <Select value={form.pricingType} items={pricingItems} onValueChange={(v) => setForm({ ...form, pricingType: v ?? "PER_PERSON" })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PER_PERSON">Per person</SelectItem>
                  <SelectItem value="FIXED_GROUP">Fixed group</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">{field("Inclusions (comma separated)", "inclusions")}</div>
            <div className="sm:col-span-2">{field("Exclusions (comma separated)", "exclusions")}</div>
            {field("Contact name", "contactName")}
            {field("Contact phone", "contactPhone")}

          </div>

          {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setShowForm(false)}>Cancel</Button>
            <Button disabled={saving} onClick={savePackage} className="bg-blue-600 text-white hover:bg-blue-700">{saving ? "Saving..." : "Save package"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------- View package popup ---------- */}
      <Dialog open={viewing !== null} onOpenChange={() => setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.title}</DialogTitle>
                <DialogDescription>{viewing.origin} → {viewing.destination} · {viewing.days}D / {viewing.nights}N</DialogDescription>
              </DialogHeader>
              <Img src={viewing.coverImage} className="h-44 w-full rounded-xl" />
              <p className="text-sm text-slate-600">{viewing.description}</p>
              <p className="text-sm"><b>Price:</b> {money(viewing.price)} ({viewing.pricingType === "PER_PERSON" ? "per person" : "fixed group"})</p>
              <p className="text-sm"><b>Inclusions:</b> {viewing.inclusions.join(", ")}</p>
              <p className="text-sm"><b>Exclusions:</b> {viewing.exclusions.join(", ")}</p>
              <p className="text-sm"><b>Contact:</b> {viewing.contactName} · {viewing.contactPhone}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
}