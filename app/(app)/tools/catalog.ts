import type { ConnectedTool } from "@/app/_components/tool-card";

export const tools: ConnectedTool[] = [
  {
    name: "Cordless drill",
    category: "drilling",
    availability: "available",
    condition: "Good",
    neighborhood: "North side",
    ownerName: "Amélie R.",
    description:
      "18V drill with two batteries and a charger. Two hours is usually plenty for a shelf or a flat-pack.",
  },
  {
    name: "Circular saw",
    category: "cutting",
    availability: "lent_out",
    condition: "Good",
    neighborhood: "Riverside",
    ownerName: "Karim B.",
    description:
      "1400W saw with a fresh blade. Ask for the dust extraction attachment if you are working indoors.",
  },
  {
    name: "Socket set",
    category: "fastening",
    availability: "available",
    condition: "Like new",
    neighborhood: "Old town",
    ownerName: "Léa M.",
    description:
      "Metric sockets, 8 to 32 mm, with a ratchet and extensions. Complete set, nothing missing.",
  },
  {
    name: "Laser measure",
    category: "measuring",
    availability: "maintenance",
    condition: "Battery spare needed",
    neighborhood: "Hill district",
    ownerName: "Tom D.",
    description:
      "Accurate to a millimetre up to 40 m. Currently waiting for a replacement battery.",
  },
  {
    name: "Hedge trimmer",
    category: "gardening",
    availability: "available",
    condition: "Used",
    neighborhood: "South gardens",
    ownerName: "Nora S.",
    description:
      "Cordless trimmer, ideal for a quick hedge tidy. Blade was sharpened this spring.",
  },
];
