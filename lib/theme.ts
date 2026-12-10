import { Building2, Landmark, Mountain, Palmtree, Sun, Castle, type LucideIcon } from "lucide-react";

export interface DestTheme {
  gradient: string; // Tailwind gradient classes for a banner or tile
  soft: string; // light tint for backgrounds
  icon: LucideIcon;
}

const themes: Record<string, DestTheme> = {
  australia: { gradient: "from-orange-600 via-rose-600 to-pink-700", soft: "bg-orange-50", icon: Sun },
  pacific: { gradient: "from-cyan-600 via-teal-600 to-emerald-700", soft: "bg-cyan-50", icon: Palmtree },
  india: { gradient: "from-amber-600 via-orange-600 to-pink-700", soft: "bg-amber-50", icon: Landmark },
  usa: { gradient: "from-indigo-600 via-blue-600 to-sky-500", soft: "bg-indigo-50", icon: Building2 },
  asia: { gradient: "from-rose-600 via-fuchsia-600 to-violet-700", soft: "bg-rose-50", icon: Mountain },
  europe: { gradient: "from-violet-600 via-purple-500 to-sky-500", soft: "bg-violet-50", icon: Castle },
};

export function destTheme(destination: string): DestTheme {
  const d = destination.toLowerCase();
  if (d.includes("australia") || d.includes("gold coast") || d.includes("sydney")) return themes.australia;
  if (d.includes("usa") || d.includes("los angeles") || d.includes("america")) return themes.usa;
  if (d.includes("india") || d.includes("mumbai")) return themes.india;
  if (d.includes("rarotonga") || d.includes("fiji") || d.includes("samoa") || d.includes("pacific")) return themes.pacific;
  if (d.includes("europe") || d.includes("london")) return themes.europe;
  return themes.asia;
}

/** Theme for a region key from lib/places (including regions found by online search). */
export function regionTheme(region: string): DestTheme {
  const map: Record<string, string> = { nz: "pacific", americas: "usa", mideast: "india", africa: "india" };
  return themes[map[region] ?? region] ?? themes.asia;
}

export const featuredDestinations = [
  { name: "Australia", blurb: "Theme parks, beaches and whānau across the ditch", key: "australia", place: "Sydney Harbour", photo: "1506973035872-a4ec16b8e8d9" },
  { name: "Pacific Islands", blurb: "Rarotonga, Fiji and Samoa: lagoons for the whole family", key: "pacific", place: "Tropical beach", photo: "1507525428034-b723cf961d3e" },
  { name: "India", blurb: "Weddings, festivals and long visits home", key: "india", place: "Taj Mahal, Agra", photo: "1564507592333-c60657eea523" },
  { name: "USA", blurb: "Disneyland, road trips and family on the west coast", key: "usa", place: "Hollywood, Los Angeles", photo: "1534190760961-74e8c1c5c3da" },
  { name: "Asia", blurb: "Singapore stopovers, Japan in spring, family in China", key: "asia", place: "Kyoto, Japan", photo: "1493976040374-85c8e12f0c0e" },
  { name: "Europe", blurb: "The big OE, river cruises and reunions", key: "europe", place: "Paris, France", photo: "1499856871958-5b9627545d1a" },
].map((d) => ({ ...d, ...themes[d.key], image: unsplash(d.photo) }));

export function unsplash(id: string, w = 800, h = 500) {
  return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&auto=format&q=75`;
}
