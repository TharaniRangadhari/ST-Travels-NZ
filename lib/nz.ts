// Home page content for travel within Aotearoa New Zealand.
// Photos: Wikimedia Commons (credited on the page). Flying times are typical, not schedules.

const commons = (path: string) => `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}`;

export interface NzPlace {
  name: string;
  region: string;
  island: "North Island" | "South Island";
  blurb: string;
  image: string;
  imageAlt?: string; // when the photo shows a spot near the place rather than the place itself
  airport: string; // nearest airport code in lib/places
  tags: string[];
}

export const nzPlaces: NzPlace[] = [
  {
    name: "Queenstown", region: "Otago", island: "South Island", airport: "ZQN",
    blurb: "Lake Wakatipu, ski fields in winter and adventure all year round.",
    image: commons("c/c9/Queenstown_1_%288168013172%29.jpg/960px-Queenstown_1_%288168013172%29.jpg"),
    tags: ["Adventure", "Ski"],
  },
  {
    name: "Rotorua", region: "Bay of Plenty", island: "North Island", airport: "ROT",
    blurb: "Geothermal parks, hot pools, mountain biking and Māori culture.",
    image: commons("a/ab/ChampagnePool-Wai-O-Tapu_rotated_MC.jpg/960px-ChampagnePool-Wai-O-Tapu_rotated_MC.jpg"),
    imageAlt: "Champagne Pool at Wai-O-Tapu, near Rotorua",
    tags: ["Culture", "Family"],
  },
  {
    name: "Bay of Islands", region: "Northland", island: "North Island", airport: "KKE",
    blurb: "Dolphins, sailing, beaches and history at Waitangi.",
    image: commons("6/64/Lookout_over_Motuarohia_Island_%28Roberton_Island%29.jpg/960px-Lookout_over_Motuarohia_Island_%28Roberton_Island%29.jpg"),
    tags: ["Beach", "Family"],
  },
  {
    name: "Milford Sound", region: "Fiordland", island: "South Island", airport: "ZQN",
    blurb: "Waterfalls and sheer cliffs on a cruise through Piopiotahi.",
    image: commons("d/d9/Milford_Sound_Mitre_Peak.JPG/960px-Milford_Sound_Mitre_Peak.JPG"),
    tags: ["Scenic", "Nature"],
  },
  {
    name: "Aoraki / Mount Cook", region: "Canterbury", island: "South Island", airport: "CHC",
    blurb: "Aotearoa's highest peak, glacier lakes and dark-sky stargazing.",
    image: commons("b/bf/Aoraki_Mount_Cook.JPG/960px-Aoraki_Mount_Cook.JPG"),
    tags: ["Walks", "Stargazing"],
  },
  {
    name: "Abel Tasman National Park", region: "Tasman", island: "South Island", airport: "NSN",
    blurb: "Golden beaches, kayaking and an easy-going Great Walk.",
    image: commons("5/56/AnchorageBayNZDec022024_02.jpg/960px-AnchorageBayNZDec022024_02.jpg"),
    tags: ["Beach", "Walks"],
  },
  {
    name: "Kaikōura", region: "Canterbury", island: "South Island", airport: "CHC",
    blurb: "Whale watching, seals and crayfish with mountain views.",
    image: commons("a/a3/Viewing_Platform_Kaikoura_Peninsular._%2814323884099%29.jpg/960px-Viewing_Platform_Kaikoura_Peninsular._%2814323884099%29.jpg"),
    tags: ["Wildlife", "Scenic"],
  },
  {
    name: "Franz Josef Glacier", region: "West Coast", island: "South Island", airport: "HKK",
    blurb: "Heli-hikes, rainforest walks and glacier views on the Coast.",
    image: commons("d/da/Franz_Josef_Glacier_-_K%C4%81_Roimata_o_Hine_Hukatere_-_FranzJosef10000.jpg/960px-Franz_Josef_Glacier_-_K%C4%81_Roimata_o_Hine_Hukatere_-_FranzJosef10000.jpg"),
    tags: ["Nature", "Adventure"],
  },
];

/** Popular domestic routes shown on the home page. */
export const domesticRoutes: [string, string][] = [
  ["AKL", "ZQN"],
  ["AKL", "CHC"],
  ["AKL", "WLG"],
  ["WLG", "CHC"],
  ["AKL", "DUD"],
  ["AKL", "NSN"],
  ["WLG", "ZQN"],
  ["CHC", "ROT"],
];
