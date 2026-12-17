export const categories = [
  "All events",
  "Music",
  "Technology",
  "Business",
  "Arts & culture",
  "Food & drink",
  "Sports",
  "Education",
  "Faith",
  "Community",
  "Nightlife",
] as const;
export const cities = [
  "All locations",
  "Lagos",
  "Abuja",
  "Port Harcourt",
  "Ibadan",
  "Online",
];
type Demo = [
  string,
  number,
  number,
  string,
  number,
  number,
  string,
  string,
  string,
  boolean?,
];
// title, category, location, venue, price in naira, days ahead, WAT, artwork, description, sold out
const programme: Demo[] = [
  [
    "The Lagos Sound Sessions",
    1,
    1,
    "Muri Okunola Park",
    10000,
    3,
    "7:00 PM",
    "0",
    "An open-air evening of live Afrobeats, with emerging Lagos vocalists and a closing set from the house band.",
  ],
  [
    "Design Assembly Lagos",
    4,
    1,
    "The Zone, Gbagada",
    5000,
    5,
    "10:00 AM",
    "design",
    "Meet graphic designers, illustrators and type makers for studio talks, a poster exhibition and portfolio reviews.",
  ],
  [
    "Palmwine Picnic",
    5,
    2,
    "Jabi Lake Park",
    7500,
    4,
    "2:00 PM",
    "2",
    "Bring a mat for a lakeside afternoon of local food stalls, palm wine tastings and acoustic sets.",
  ],
  [
    "After Dark",
    10,
    3,
    "GRA Phase 2",
    15000,
    9,
    "9:00 PM",
    "1",
    "A night of house and amapiano with a rotating lineup of DJs in Port Harcourt.",
  ],
  [
    "Jazz on the Terrace",
    1,
    2,
    "Wuse 2",
    12000,
    11,
    "6:00 PM",
    "7",
    "A brass quartet plays an intimate sunset set on the terrace.",
  ],
  [
    "Lagos Print Club",
    4,
    1,
    "Yaba",
    5000,
    1,
    "3:00 PM",
    "3",
    "Learn to screen print and take your own two-colour poster home. All materials are supplied.",
  ],
  [
    "Build Africa Summit",
    2,
    2,
    "Central Business District",
    0,
    2,
    "9:00 AM",
    "4",
    "Local engineering teams walk through the decisions behind their latest products, followed by open questions.",
  ],
  [
    "Sunday Jollof Club",
    5,
    1,
    "Lekki Phase 1",
    8500,
    4,
    "1:00 PM",
    "5",
    "Taste three regional takes on jollof at a shared table and meet the cooks behind each recipe.",
  ],
  [
    "Run the City",
    6,
    1,
    "Onikan",
    0,
    3,
    "6:30 AM",
    "6",
    "An easy five-kilometre group run with pace leaders and a walking group. Meet at the starting flag.",
  ],
  [
    "Founders at Lunch",
    3,
    3,
    "Old GRA",
    3000,
    2,
    "12:00 PM",
    "8",
    "Compare notes with small business owners over lunch. Bring a question about your first customers.",
  ],
  [
    "Money for Creatives",
    7,
    5,
    "Online workshop",
    0,
    0,
    "8:00 PM",
    "money",
    "Learn to price a project, plan expenses and prepare a simple quote during this live workshop.",
  ],
  [
    "The Reading Room",
    9,
    4,
    "Bodija",
    0,
    6,
    "4:00 PM",
    "books",
    "A quiet hour of reading followed by a group discussion. Bring any book you love.",
  ],
  [
    "Gather in Praise",
    8,
    2,
    "Garki",
    0,
    10,
    "5:00 PM",
    "faith",
    "Join community choirs for an evening of thanksgiving and shared singing.",
  ],
  [
    "Frontend Circle",
    2,
    5,
    "Online meetup",
    0,
    7,
    "6:00 PM",
    "code",
    "Explore accessible interfaces together in a live code review with frontend developers.",
  ],
  [
    "Market Makers",
    3,
    1,
    "Victoria Island",
    20000,
    14,
    "9:30 AM",
    "market",
    "A practical clinic on retail distribution and getting your goods onto store shelves.",
    true,
  ],
  [
    "Neighbourhood Sketch Walk",
    9,
    4,
    "Dugbe",
    0,
    12,
    "8:00 AM",
    "walk",
    "Walk through the city with a sketchbook and stop to draw favourite buildings with local artists.",
  ],
];
export const dayMs = 86400000;
export function lagosDay() {
  return Math.floor((Date.now() + 3600000) / dayMs);
}
export const iso = (day: number) =>
  new Date(day * dayMs).toISOString().slice(0, 10);
export function eventsFor(day: number) {
  const saturday = (6 - new Date(day * dayMs).getUTCDay() + 7) % 7;
  return programme.map(
    (
      [
        title,
        category,
        city,
        venue,
        price,
        offset,
        time,
        art,
        description,
        sold,
      ],
      index,
    ) => {
      const date = day + (art === "5" ? saturday + 1 : offset);
      const [hour, minute] = time.split(/[ :]/).map(Number);
      const minutes =
        ((hour % 12) + (time.endsWith("PM") ? 12 : 0)) * 60 + minute;
      return {
        id: title.toLowerCase().replaceAll(" ", "-"),
        title,
        city: cities[city],
        category: categories[category],
        venue,
        price,
        time,
        art,
        description,
        sold,
        date,
        minutes,
        index,
        when: new Date(date * dayMs).toLocaleDateString("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }),
        cost: sold
          ? "Sold out"
          : price
            ? "₦" + price.toLocaleString("en-NG")
            : "Free",
      };
    },
  );
}
export type Listing = ReturnType<typeof eventsFor>[number] & {
  /** A real published event rather than a demo listing. */
  live?: boolean;
  /** Public artwork URL for live events. */
  image?: string;
  fit?: "contain" | "cover";
};
export const defaults = {
  q: "",
  city: cities[0],
  category: "All events",
  date: "Any date",
  price: "Any price",
  from: "",
  to: "",
  min: "",
  max: "",
  sort: "Upcoming",
};
export type Filters = typeof defaults;
export const dates = [
  "Any date",
  "Today",
  "Tomorrow",
  "This weekend",
  "Custom dates",
];
export const prices = ["Any price", "Free", "Paid", "Price range"];
export function matches(events: Listing[], f: Filters, day: number) {
  const weekday = new Date(day * dayMs).getUTCDay();
  const start = day + (weekday === 0 ? -1 : 6 - weekday);
  return events
    .filter((e) => {
      const text = [e.title, e.category, e.city, e.venue, e.description]
        .join(" ")
        .toLowerCase();
      if (
        !f.q
          .toLowerCase()
          .trim()
          .split(/\s+/)
          .every((term) => text.includes(term))
      )
        return false;
      if (
        (f.city !== cities[0] && f.city !== e.city) ||
        (f.category !== categories[0] && f.category !== e.category)
      )
        return false;
      if ((f.price === "Free" && e.price) || (f.price === "Paid" && !e.price))
        return false;
      if (
        f.price === "Price range" &&
        (e.price < Number(f.min) || (f.max && e.price > Number(f.max)))
      )
        return false;
      if (
        (f.date === "Today" && e.date !== day) ||
        (f.date === "Tomorrow" && e.date !== day + 1)
      )
        return false;
      if (f.date === "This weekend" && (e.date < start || e.date > start + 1))
        return false;
      return (
        f.date !== "Custom dates" ||
        ((!f.from || iso(e.date) >= f.from) && (!f.to || iso(e.date) <= f.to))
      );
    })
    .sort((a, b) =>
      f.sort === "Newly added"
        ? b.index - a.index
        : a.date - b.date || a.minutes - b.minutes,
    );
}
