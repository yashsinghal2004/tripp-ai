// ---------------------------------------------------------------
// DUMMY DATA - only to see how the UI looks.
// Later, replace these with real API calls (axios) from your backend.
// Images come from picsum.photos (random photos, same seed = same photo).
// ---------------------------------------------------------------

export const photo = (seed: string, w = 800, h = 500) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

// ---------- Types ----------
export interface Activity {
  time: string;
  placeName: string;
  description: string;
  imageUrl: string;
  duration: string;
  estimatedCost: number;
  lat: number;
  lng: number;
}

export interface DayPlan {
  day: number;
  date: string;
  title: string;
  transport: string;
  estimatedCost: number;
  activities: Activity[];
}

export interface Trip {
  id: string;
  title: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  days: number;
  nights: number;
  travellers: number;
  budget: number;
  estimated: number;
  createdAt: string;
  coverImage: string;
  summary: string;
  highlights: string[];
  attractions: string[];
  stays: string[];
  food: string[];
  transport: string[];
  tips: string[];
  sources: { title: string; url: string }[];
  budgetBreakdown: { name: string; value: number }[];
  itinerary: DayPlan[];
}

export interface TravelPackage {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  origin: string;
  destination: string;
  days: number;
  nights: number;
  minTravellers: number;
  maxTravellers: number;
  price: number;
  pricingType: "PER_PERSON" | "FIXED_GROUP";
  inclusions: string[];
  exclusions: string[];
  contactName: string;
  contactPhone: string;
  isActive: boolean;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  tripCoins: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  userName: string;
  orderId: string;
  amount: number;
  coins: number;
  status: "SUCCESS" | "PENDING" | "FAILED";
  date: string;
}

// ---------- Goa trip (full detail) ----------
const goaBreakdown = [
  { name: "Transportation", value: 12000 },
  { name: "Accommodation", value: 12000 },
  { name: "Food & Dining", value: 6000 },
  { name: "Activities", value: 5000 },
  { name: "Shopping", value: 2000 },
  { name: "Miscellaneous", value: 1000 },
];

const goaTrip: Trip = {
  id: "trip-goa",
  title: "Goa Escape",
  origin: "Delhi",
  destination: "Goa",
  startDate: "2026-12-20",
  endDate: "2026-12-24",
  days: 5,
  nights: 4,
  travellers: 4,
  budget: 40000,
  estimated: 38000,
  createdAt: "2026-12-06",
  coverImage: photo("goa-beach", 1200, 600),
  summary:
    "Sun-kissed beaches, vibrant nightlife, historic Portuguese architecture and coastal food. Your 5-day plan balances relaxation with culture and water sports.",
  highlights: ["Golden beaches", "Portuguese heritage", "Water sports", "Spice plantations", "Beach shacks"],
  attractions: ["Palolem Beach", "Dudhsagar Falls", "Fort Aguada", "Fontainhas"],
  stays: ["Beach resort in South Goa (~₹3,000/night)", "Boutique villa in Calangute (~₹4,500/night)"],
  food: ["Goan fish curry", "Bebinca", "Pork vindaloo", "Feni cocktails at beach shacks"],
  transport: ["Airport cab on arrival", "Rented scooters for local trips", "Private cab for long distances"],
  tips: ["Best time: November to February", "Carry sunscreen and cash for shacks", "Book water sports early"],
  sources: [{ title: "Goa Tourism", url: "https://goa-tourism.com" }],
  budgetBreakdown: goaBreakdown,
  itinerary: [
    {
      day: 1, date: "2026-12-20", title: "Arrival & Beach Exploration", transport: "Airport Cab", estimatedCost: 7500,
      activities: [
        { time: "10:00 AM", placeName: "Arrive at Goa Airport & Resort Check-in", description: "Private transfer to your beach resort. Relax by the pool.", imageUrl: photo("goa-resort"), duration: "2 hours", estimatedCost: 2500, lat: 15.3808, lng: 73.8314 },
        { time: "04:00 PM", placeName: "Sunset Walk at Palolem Beach", description: "Stroll on soft white sand and enjoy golden hour. Dinner at a shack.", imageUrl: photo("palolem"), duration: "3 hours", estimatedCost: 5000, lat: 15.01, lng: 74.0232 },
      ],
    },
    {
      day: 2, date: "2026-12-21", title: "Heritage & Spice Plantations", transport: "Scooter / Cab", estimatedCost: 8000,
      activities: [
        { time: "09:00 AM", placeName: "Spice Plantation Tour", description: "Guided walk through spice farms with a traditional Goan lunch snack.", imageUrl: photo("spice-farm"), duration: "3 hours", estimatedCost: 2500, lat: 15.403, lng: 74.015 },
        { time: "01:00 PM", placeName: "Dudhsagar Waterfalls Jeep Safari", description: "Jeep ride through the forest to the four-tiered waterfall.", imageUrl: photo("dudhsagar"), duration: "4 hours", estimatedCost: 3500, lat: 15.3144, lng: 74.3143 },
        { time: "07:00 PM", placeName: "Dinner at Fontainhas", description: "Eat at a local Goan restaurant in the colourful Latin Quarter.", imageUrl: photo("fontainhas"), duration: "2 hours", estimatedCost: 2000, lat: 15.4989, lng: 73.8278 },
      ],
    },
    {
      day: 3, date: "2026-12-22", title: "Water Sports & Sunset Cruise", transport: "Private Cab", estimatedCost: 9500,
      activities: [
        { time: "10:00 AM", placeName: "Water Sports at Baga Beach", description: "Parasailing, jet ski and banana boat with certified instructors.", imageUrl: photo("baga"), duration: "3 hours", estimatedCost: 4500, lat: 15.5553, lng: 73.7517 },
        { time: "05:00 PM", placeName: "Mandovi Sunset Cruise", description: "Evening river cruise with live music and snacks.", imageUrl: photo("mandovi"), duration: "2 hours", estimatedCost: 3500, lat: 15.5007, lng: 73.8264 },
        { time: "08:00 PM", placeName: "Dinner at Anjuna Beach Shack", description: "Fresh seafood by the sea.", imageUrl: photo("anjuna"), duration: "2 hours", estimatedCost: 1500, lat: 15.5736, lng: 73.7413 },
      ],
    },
    {
      day: 4, date: "2026-12-23", title: "Old Goa Churches & Night Market", transport: "Local Rental", estimatedCost: 7000,
      activities: [
        { time: "10:00 AM", placeName: "Basilica of Bom Jesus", description: "UNESCO World Heritage church in Old Goa.", imageUrl: photo("basilica"), duration: "2 hours", estimatedCost: 1500, lat: 15.5009, lng: 73.9116 },
        { time: "01:00 PM", placeName: "Fontainhas Latin Quarter Walk", description: "Heritage walk through painted Portuguese houses.", imageUrl: photo("latin-quarter"), duration: "2 hours", estimatedCost: 1500, lat: 15.4989, lng: 73.8278 },
        { time: "07:00 PM", placeName: "Saturday Night Market, Arpora", description: "Shopping, live music and street food.", imageUrl: photo("night-market"), duration: "3 hours", estimatedCost: 4000, lat: 15.564, lng: 73.787 },
      ],
    },
    {
      day: 5, date: "2026-12-24", title: "Relaxation & Departure", transport: "Airport Transfer", estimatedCost: 6000,
      activities: [
        { time: "09:00 AM", placeName: "Brunch & Pool Time", description: "Slow morning at the resort before checkout.", imageUrl: photo("pool"), duration: "3 hours", estimatedCost: 2500, lat: 15.0125, lng: 74.021 },
        { time: "12:00 PM", placeName: "Souvenir Shopping, Panjim Market", description: "Cashew, spices and handicrafts.", imageUrl: photo("panjim"), duration: "2 hours", estimatedCost: 2000, lat: 15.4965, lng: 73.83 },
        { time: "03:00 PM", placeName: "Airport Transfer", description: "Drop to Dabolim airport for your flight.", imageUrl: photo("airport"), duration: "1 hour", estimatedCost: 1500, lat: 15.3808, lng: 73.8314 },
      ],
    },
  ],
};

// Other trips reuse the Goa itinerary, only the basic details change (it's dummy data!)
const scaleBreakdown = (total: number) => {
  const items = goaBreakdown.map((b) => ({
    name: b.name,
    value: Math.round((b.value * total) / 38000 / 100) * 100,
  }));
  items[items.length - 1].value += total - items.reduce((sum, b) => sum + b.value, 0);
  return items;
};

const others = [
  { id: "trip-manali", title: "Manali Adventure", origin: "Delhi", destination: "Manali", startDate: "2026-12-28", endDate: "2026-12-31", days: 4, nights: 3, travellers: 1, budget: 25000, estimated: 24000, createdAt: "2026-12-03" },
  { id: "trip-jaipur", title: "Jaipur Heritage", origin: "Delhi", destination: "Jaipur", startDate: "2027-01-10", endDate: "2027-01-12", days: 3, nights: 2, travellers: 2, budget: 15000, estimated: 14200, createdAt: "2026-12-01" },
  { id: "trip-kerala", title: "Kerala Retreat", origin: "Mumbai", destination: "Kerala", startDate: "2027-01-18", endDate: "2027-01-23", days: 6, nights: 5, travellers: 2, budget: 45000, estimated: 43000, createdAt: "2026-11-24" },
  // estimated is MORE than budget here, so you can see the warning
  { id: "trip-rishikesh", title: "Rishikesh Adventure", origin: "Delhi", destination: "Rishikesh", startDate: "2027-02-14", endDate: "2027-02-16", days: 3, nights: 2, travellers: 3, budget: 11000, estimated: 11500, createdAt: "2026-11-17" },
  { id: "trip-udaipur", title: "Udaipur Getaway", origin: "Ahmedabad", destination: "Udaipur", startDate: "2027-03-02", endDate: "2027-03-05", days: 4, nights: 3, travellers: 2, budget: 22000, estimated: 21000, createdAt: "2026-11-08" },
];

export const trips: Trip[] = [
  goaTrip,
  ...others.map((o) => ({
    ...goaTrip,
    ...o,
    coverImage: photo(o.destination.toLowerCase(), 1200, 600),
    summary: `A ${o.days}-day ${o.destination} plan made by AI for ${o.travellers} traveller(s).`,
    budgetBreakdown: scaleBreakdown(o.estimated),
  })),
];

export const getTrip = (id?: string) => trips.find((t) => t.id === id);

// ---------- Travel guide packages (created by admin) ----------
export const packages: TravelPackage[] = [
  {
    id: "pkg-1", title: "Goa Complete Travel Package", coverImage: photo("pkg-goa-1"),
    description: "Manually curated package matching Delhi to Goa itinerary with stay, breakfast and guided sightseeing.",
    origin: "Delhi", destination: "Goa", days: 5, nights: 4, minTravellers: 2, maxTravellers: 6,
    price: 8500, pricingType: "PER_PERSON",
    inclusions: ["Hotel stay", "Daily breakfast", "Local transport", "Guided sightseeing"],
    exclusions: ["Personal expenses", "Entry tickets", "Club / watersports"],
    contactName: "Aarav Sharma", contactPhone: "+91 98765 43210", isActive: true,
  },
  {
    id: "pkg-2", title: "Goa Beach Adventure Add-on", coverImage: photo("pkg-goa-2"),
    description: "Water sports bundle with scuba diving, jet ski and parasailing with certified instructors.",
    origin: "Delhi", destination: "Goa", days: 5, nights: 4, minTravellers: 1, maxTravellers: 10,
    price: 3200, pricingType: "PER_PERSON",
    inclusions: ["Equipment rental", "Safety briefing", "Instructor guidance", "GoPro photos"],
    exclusions: ["Hotel pickup/drop outside designated zones"],
    contactName: "Goa Watersports Hub", contactPhone: "+91 98111 22334", isActive: true,
  },
  {
    id: "pkg-3", title: "Goa Sunset Serenade & Coastal Retreat", coverImage: photo("pkg-goa-3"),
    description: "Relaxed coastal retreat with sunset dinners and spa sessions.",
    origin: "Mumbai", destination: "Goa", days: 5, nights: 4, minTravellers: 2, maxTravellers: 12,
    price: 24999, pricingType: "PER_PERSON",
    inclusions: ["Resort stay", "All meals", "Spa session"], exclusions: ["Flights"],
    contactName: "Aarav Sharma", contactPhone: "+91 98765 43210", isActive: true,
  },
  {
    id: "pkg-4", title: "Luxury Infinity Pool & Beach Villa Getaway", coverImage: photo("pkg-goa-4"),
    description: "Private villa with infinity pool near Palolem beach.",
    origin: "Bangalore", destination: "Palolem", days: 4, nights: 3, minTravellers: 2, maxTravellers: 8,
    price: 32500, pricingType: "FIXED_GROUP",
    inclusions: ["Private villa", "Breakfast", "Airport pickup"], exclusions: ["Lunch & dinner"],
    contactName: "Aarav Sharma", contactPhone: "+91 98765 43210", isActive: true,
  },
  {
    id: "pkg-5", title: "Fisherman's Cove Culinary & Cultural Trail", coverImage: photo("pkg-goa-5"),
    description: "Food and culture trail through South Goa fishing villages.",
    origin: "Delhi", destination: "South Goa", days: 3, nights: 2, minTravellers: 2, maxTravellers: 15,
    price: 18000, pricingType: "PER_PERSON",
    inclusions: ["Homestay", "Cooking class", "Local guide"], exclusions: ["Alcohol"],
    contactName: "Aarav Sharma", contactPhone: "+91 98765 43210", isActive: false,
  },
];

// Matching logic (same idea as in your PRD)
export const packagePrice = (p: TravelPackage, travellers: number) =>
  p.pricingType === "PER_PERSON" ? p.price * travellers : p.price;

export const matchPackages = (trip: Trip) =>
  packages.filter(
    (p) =>
      p.isActive &&
      p.origin === trip.origin &&
      p.destination === trip.destination &&
      p.days === trip.days &&
      trip.travellers >= p.minTravellers &&
      trip.travellers <= p.maxTravellers
  );

// ---------- Admin data ----------
export const users: AppUser[] = [
  { id: "u1", name: "Aarav Sharma", email: "aarav@example.com", role: "ADMIN", tripCoins: 420, createdAt: "2026-10-01" },
  { id: "u2", name: "Priya Verma", email: "priya@example.com", role: "USER", tripCoins: 150, createdAt: "2026-10-12" },
  { id: "u3", name: "Rohan Gupta", email: "rohan@example.com", role: "USER", tripCoins: 50, createdAt: "2026-10-20" },
  { id: "u4", name: "Sneha Iyer", email: "sneha@example.com", role: "USER", tripCoins: 650, createdAt: "2026-11-02" },
  { id: "u5", name: "Karan Mehta", email: "karan@example.com", role: "USER", tripCoins: 100, createdAt: "2026-11-15" },
];

export const payments: Payment[] = [
  { id: "pay_001", userName: "Sneha Iyer", orderId: "order_Nk1a2B3c", amount: 199, coins: 500, status: "SUCCESS", date: "2026-12-05" },
  { id: "pay_002", userName: "Priya Verma", orderId: "order_Nk1a9X7d", amount: 49, coins: 100, status: "SUCCESS", date: "2026-12-04" },
  { id: "pay_003", userName: "Karan Mehta", orderId: "order_Nk0z4Q8e", amount: 349, coins: 1000, status: "PENDING", date: "2026-12-03" },
  { id: "pay_004", userName: "Rohan Gupta", orderId: "order_Nj9y3P2f", amount: 199, coins: 500, status: "FAILED", date: "2026-12-01" },
  { id: "pay_005", userName: "Aarav Sharma", orderId: "order_Nj8x1M5g", amount: 349, coins: 1000, status: "SUCCESS", date: "2026-11-28" },
];

export const stats = {
  users: 1248,
  trips: 3420,
  revenue: 184500,
  activePackages: 18,
  coinsPurchased: 52000,
  coinsConsumed: 171000,
};

export const monthly = [
  { month: "Jul", trips: 320, revenue: 21000 },
  { month: "Aug", trips: 410, revenue: 26500 },
  { month: "Sep", trips: 520, revenue: 31000 },
  { month: "Oct", trips: 610, revenue: 35500 },
  { month: "Nov", trips: 700, revenue: 38000 },
  { month: "Dec", trips: 860, revenue: 32500 },
];

export const popularDestinations = [
  { name: "Goa", trips: 420 },
  { name: "Manali", trips: 360 },
  { name: "Jaipur", trips: 290 },
  { name: "Kerala", trips: 260 },
  { name: "Rishikesh", trips: 190 },
];
