import {
  AirVent, Bath, BedDouble, Beer, Bug, Building2, CakeSlice, CalendarDays, Candy, Car, Clock, CookingPot,
  CreditCard, Eye, Fish, Flower2, GlassWater, Heater, Landmark, Layers, Map, Milk, PillBottle, Plane, Receipt, Refrigerator,
  Package, Repeat, Sandwich, Soup, Sun, Thermometer, Ticket, TrainFront, WashingMachine, Wine, Bandage, Pipette, Brush,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { IconName } from "@/lib/game/types";

const COFFEE = "#6b3f22";
const LATTE = "#c99a6b";
const CRUST = "#d79a45";

/** Café drinks differ mostly by vessel and fill, which stock icons can't show, so these are drawn. */
const DRAWN: Partial<Record<IconName, ReactNode>> = {
  espresso: (<><path d="M17 24h14v8a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6z" fill="#fff" /><path d="M18 26h12v2H18z" fill={COFFEE} stroke="none" /><path d="M31 26h3a3 3 0 0 1 0 6h-3M12 41h24" /></>),
  milkyCup: (<><path d="M8 18h26v10a11 11 0 0 1-11 11h-4A11 11 0 0 1 8 28z" fill="#fff" /><path d="M9.500 20h23v4h-23z" fill={LATTE} stroke="none" /><path d="M34 21h3a5 5 0 0 1 0 10h-3M6 43h30" /></>),
  tallGlass: (<><path d="M15 6h18l-2 36H17z" fill="#fff" /><path d="M16.500 15h15l-1.500 26H18z" fill={LATTE} stroke="none" /><path d="M16.300 11h15.400l-.2 4H16.500z" fill="#f3e3cf" stroke="none" /><path d="M15 6h18l-2 36H17z" /></>),
  tea: (<><path d="M8 18h26v10a11 11 0 0 1-11 11h-4A11 11 0 0 1 8 28z" fill="#fff" /><path d="M9.500 20h23v4h-23z" fill="#c9842b" stroke="none" /><path d="M34 21h3a5 5 0 0 1 0 10h-3M20 18v-7M17 5h6v6h-6z" /></>),
  juice: (<><path d="M14 12h20l-2 30H16z" fill="#fff" /><path d="M15.300 19h17.400L31 41H17z" fill="#f29a1f" stroke="none" /><path d="M14 12h20l-2 30H16zM26 12l4-8h5" /></>),
  toast: (<><path d="M9 20c-3-7 4-11 10-10h10c6-1 13 3 10 10l-2 3v16H11V23z" fill={CRUST} /><path d="M18 22h12v9H18z" fill="#ffe58a" /></>),
  melt: (<><path d="M6 14h36v7H6zM6 31h36v7H6z" fill={CRUST} /><path d="M6 21h36v4H6z" fill="#ffd34d" /><path d="M6 25h36v6H6z" fill="#e58f8f" /></>),
  tart: (<><path d="M7 22h34l-5 17H12z" fill={CRUST} /><ellipse cx="24" cy="22" rx="17" ry="7" fill="#ffd34d" /><path d="M16 21h5M25 24h6M26 19h4" stroke={COFFEE} strokeWidth="3" /></>),
};

const LINE: Partial<Record<IconName, LucideIcon>> = {
  water: GlassWater, beer: Beer, sandwich: Sandwich, soup: Soup, fish: Fish, cake: CakeSlice, pot: CookingPot, wine: Wine, stack: Layers, sweet: Candy,
  ticket: Ticket, roundTrip: Repeat, card: CreditCard, calendar: CalendarDays, clock: Clock, receipt: Receipt, map: Map, plane: Plane, city: Landmark, train: TrainFront,
  balcony: Flower2, elevator: Building2, garage: Car, kitchen: Refrigerator, ac: AirVent, heating: Heater, bed: BedDouble, bath: Bath, washer: WashingMachine,
  bandage: Bandage, sun: Sun, thermometer: Thermometer, toothbrush: Brush, toothpaste: Pipette, syrup: PillBottle, eye: Eye, cream: Milk, bug: Bug,
};

export function ItemArt({ icon, size = 48 }: { icon: IconName; size?: number }) {
  const drawn = DRAWN[icon];
  if (drawn) {
    return (
      <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke="#12211d" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
        {drawn}
      </svg>
    );
  }
  const Icon = LINE[icon] ?? Package;
  return <Icon size={size * 0.85} strokeWidth={1.6} color="#12211d" aria-hidden />;
}
