// cn — class merge helper (shadcn/ui convention). FOSS: clsx + tailwind-merge (MIT).
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
