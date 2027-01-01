import {
  BedDouble,
  Building2,
  Car,
  DoorOpen,
  FlaskConical,
  GraduationCap,
  Landmark,
  Library,
  Signpost,
  Trophy,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/types";

export const CATEGORY_META: Record<Category, { label: string; icon: LucideIcon }> = {
  ENTRANCE: { label: "Entrance", icon: DoorOpen },
  ACADEMIC: { label: "Academic", icon: GraduationCap },
  LABORATORY: { label: "Laboratory", icon: FlaskConical },
  LIBRARY: { label: "Library", icon: Library },
  ADMINISTRATION: { label: "Administration", icon: Landmark },
  FACILITY: { label: "Facility", icon: Building2 },
  FOOD: { label: "Food", icon: Utensils },
  HOSTEL: { label: "Hostel", icon: BedDouble },
  SPORTS: { label: "Sports", icon: Trophy },
  PARKING: { label: "Parking", icon: Car },
  JUNCTION: { label: "Junction", icon: Signpost },
};
