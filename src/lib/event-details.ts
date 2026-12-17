import { dayMs, eventsFor, lagosDay, type Listing } from "./events";

const hosts: Record<string, string> = {
  "0": "Lagos Sound Collective",
  design: "Assembly Studio",
  "2": "Palmwine Social",
  "1": "After Hours PH",
  "7": "Lagos Sound Collective",
  "3": "Lagos Print Club",
  "4": "Build Africa",
  "5": "The Long Table",
  "6": "City Run Club",
  "8": "Founders Circle",
  money: "Assembly Studio",
  books: "Ibadan Book Club",
  faith: "Voices of Abuja",
  code: "Build Africa",
  market: "Founders Circle",
  walk: "Ibadan Sketch Club",
};
const colours: Record<string, string> = {
  "0": "#ff9344",
  design: "#bba3ff",
  "2": "#5daeae",
  "1": "#f27bba",
  "7": "#8870fc",
  "3": "#e9874f",
  "4": "#5795ff",
  "5": "#ff9661",
  "6": "#8fbbd5",
  "8": "#ec9454",
  money: "#68ad89",
  books: "#ffbfcf",
  faith: "#ffe6ae",
  code: "#ceff83",
  market: "#629aca",
  walk: "#f19c70",
};
export function lookup(slug: string) {
  return eventsFor(lagosDay()).find((e) => e.id === slug);
}
export function details(e: Listing) {
  const host = hosts[e.art] ?? "Gadar";
  const online = e.city === "Online";
  const address = online ? "Online" : e.venue + ", " + e.city + ", Nigeria";
  const day = new Date(e.date * dayMs).toLocaleDateString("en-GB", {
    weekday: "long",
    month: "long",
    year: "numeric",
    day: "numeric",
    timeZone: "UTC",
  });
  const tickets = [
    {
      name: e.price ? "General admission" : "Free registration",
      price: e.cost,
      info: "",
    },
  ];
  if (e.art === "0")
    tickets.push({
      name: "VIP",
      price: "₦25,000",
      info: "Includes lounge access",
    });
  if (e.art === "design")
    tickets.push({
      name: "Workshop pass",
      price: "₦12,000",
      info: "Includes a hands-on studio session",
    });
  return {
    host,
    address,
    day,
    online,
    tickets,
    tint: colours[e.art] ?? "#ffbd71",
  };
}
export function related(item: Listing) {
  function score(e: Listing) {
    return (
      4 * Number(hosts[item.art] === hosts[e.art]) +
      2 * Number(item.category === e.category) +
      Number(item.city === e.city)
    );
  }
  return eventsFor(lagosDay())
    .filter((e) => e.id !== item.id)
    .sort((a, b) => score(b) - score(a) || a.date - b.date)
    .slice(0, 4);
}
