import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { FoundItem, LostItem, UnifiedItem } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CAMPUS_LOCATIONS = [
  "Main Library - 1st Floor",
  "Main Library - Study Hall",
  "Student Union Cafeteria",
  "Science & Engineering Building",
  "Computer Science Lab Wing",
  "Lecture Hall Complex",
  "Campus Recreation Center",
  "North Residence Hall",
  "South Dining Commons",
  "Bus Shuttle Stop - Gate A",
  "Auditorium & Arts Center",
  "Parking Structure B",
];

export const COMMON_COLORS = [
  "Black",
  "White",
  "Silver / Gray",
  "Blue / Navy",
  "Purple / Lavender",
  "Green",
  "Red / Maroon",
  "Yellow / Gold",
  "Orange / Peach",
  "Brown / Tan",
  "Pink",
  "Clear / Transparent",
  "Multicolor",
];

export function formatDate(dateString: string): string {
  if (!dateString) return "Unknown date";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently";
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDate(dateString);
}

export function toUnifiedLostItem(item: LostItem): UnifiedItem {
  return {
    id: item.id,
    type: "lost",
    user_id: item.user_id,
    item_name: item.item_name,
    category: item.category,
    description: item.description,
    color: item.color,
    location: item.last_seen_location,
    date: item.date_lost,
    image_url: item.image_url,
    extra_notes: item.additional_details,
    status: item.status,
    created_at: item.created_at,
    updated_at: item.updated_at,
    reporter_name: item.reporter_name,
    reporter_affiliation: item.reporter_affiliation,
  };
}

export function toUnifiedFoundItem(item: FoundItem): UnifiedItem {
  return {
    id: item.id,
    type: "found",
    user_id: item.user_id,
    item_name: item.item_name,
    category: item.category,
    description: item.description,
    color: item.color,
    location: item.found_location,
    date: item.date_found,
    image_url: item.image_url,
    extra_notes: item.additional_information,
    status: item.status,
    created_at: item.created_at,
    updated_at: item.updated_at,
    reporter_name: item.reporter_name,
    reporter_affiliation: item.reporter_affiliation,
  };
}

export function maskDisplayName(name?: string): string {
  if (!name) return "Campus Member";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}
