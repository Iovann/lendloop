import type { ToolCategory } from "@/app/_components/category";

export type PublicTool = { name: string; category: ToolCategory };

export const publicTools: PublicTool[] = [
  { name: "Cordless drill", category: "drilling" },
  { name: "Hammer drill", category: "drilling" },
  { name: "Circular saw", category: "cutting" },
  { name: "Jigsaw", category: "cutting" },
  { name: "Socket set", category: "fastening" },
  { name: "Torque wrench", category: "fastening" },
  { name: "Laser measure", category: "measuring" },
  { name: "Hedge trimmer", category: "gardening" },
  { name: "Lopper", category: "gardening" },
];
