export interface Activity {
  time: string;
  placeName: string;
  description: string;
  imageUrl: string;
  duration: string;
  estimatedCost: number;
  lat: number | null;
  lng: number | null;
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

  sources: {
    title: string;
    url: string;
  }[];

  budgetBreakdown: {
    name: string;
    value: number;
  }[];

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