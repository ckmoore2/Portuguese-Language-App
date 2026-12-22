import {
  AirVent, Bath, BedDouble, Beer, Bug, Building2, CakeSlice, CalendarDays, Candy, Car, Clock, CookingPot,
  CreditCard, Eye, Fish, Flower2, GlassWater, Heater, Landmark, Layers, Map, Milk, PillBottle, Plane, Receipt, Refrigerator,
  Package, Repeat, Sandwich, Soup, Sun, Thermometer, Ticket, TrainFront, WashingMachine, Wine, Bandage, Pipette, Brush,
  Apple, Baby, Bike, BookOpen, CalendarCheck, Carrot, ChefHat, Clapperboard, Drumstick, Egg, FileText, Flower,
  Footprints, Camera, Hash, House, Languages, Luggage, Music, Paintbrush, Salad, ShoppingBag, Stamp, Tickets, Wheat, Wind,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { IconName } from "@/lib/game/types";

const COFFEE = "#6b3f22";
const LATTE = "#c99a6b";
const CRUST = "#d79a45";

/** Café drinks differ mostly by vessel and fill, which stock icons can't show, so these are drawn. */
/** A head and shoulders with the sore spot marked, because stock icons have no "sore throat". */
function Ache({ x, y }: { x: number; y: number }) {
  return (<><circle cx="24" cy="13" r="8" fill="#fff" /><path d="M21 21v4c-7 1-11 5-11 12v6h28v-6c0-7-4-11-11-12v-4" fill="#fff" /><circle cx={x} cy={y} r="4.500" fill="#c8452f" stroke="none" /><path d={`M${x + 7} ${y - 4}l4-2M${x + 7} ${y + 1}h5`} stroke="#c8452f" /></>);
}

const DRAWN: Partial<Record<IconName, ReactNode>> = {
  espresso: (<><path d="M17 24h14v8a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6z" fill="#fff" /><path d="M18 26h12v2H18z" fill={COFFEE} stroke="none" /><path d="M31 26h3a3 3 0 0 1 0 6h-3M12 41h24" /></>),
  milkyCup: (<><path d="M8 18h26v10a11 11 0 0 1-11 11h-4A11 11 0 0 1 8 28z" fill="#fff" /><path d="M9.500 20h23v4h-23z" fill={LATTE} stroke="none" /><path d="M34 21h3a5 5 0 0 1 0 10h-3M6 43h30" /></>),
  tallGlass: (<><path d="M15 6h18l-2 36H17z" fill="#fff" /><path d="M16.500 15h15l-1.500 26H18z" fill={LATTE} stroke="none" /><path d="M16.300 11h15.400l-.2 4H16.500z" fill="#f3e3cf" stroke="none" /><path d="M15 6h18l-2 36H17z" /></>),
  tea: (<><path d="M8 18h26v10a11 11 0 0 1-11 11h-4A11 11 0 0 1 8 28z" fill="#fff" /><path d="M9.500 20h23v4h-23z" fill="#c9842b" stroke="none" /><path d="M34 21h3a5 5 0 0 1 0 10h-3M20 18v-7M17 5h6v6h-6z" /></>),
  juice: (<><path d="M14 12h20l-2 30H16z" fill="#fff" /><path d="M15.300 19h17.400L31 41H17z" fill="#f29a1f" stroke="none" /><path d="M14 12h20l-2 30H16zM26 12l4-8h5" /></>),
  toast: (<><path d="M9 20c-3-7 4-11 10-10h10c6-1 13 3 10 10l-2 3v16H11V23z" fill={CRUST} /><path d="M18 22h12v9H18z" fill="#ffe58a" /></>),
  melt: (<><path d="M6 14h36v7H6zM6 31h36v7H6z" fill={CRUST} /><path d="M6 21h36v4H6z" fill="#ffd34d" /><path d="M6 25h36v6H6z" fill="#e58f8f" /></>),
  headache: <Ache x={24} y={8} />,
  nose: <Ache x={24} y={14} />,
  throat: <Ache x={24} y={23} />,
  stomach: <Ache x={24} y={38} />,
  back: (<><path d="M20 5c-3 5-3 9 1 13 5 5 5 12 1 25h14V30c0-9-3-14-7-16-3-2-3-5-1-9z" fill="#fff" /><circle cx="24" cy="27" r="4.500" fill="#c8452f" stroke="none" /><path d="M10 22l5 2M9 28h6M10 34l5-2" stroke="#c8452f" /></>),
  tooth: (<><path d="M13 9c4-3 8 0 11 0s7-3 11 0c5 4 3 12 1 17-1 5-1 15-5 15s-3-11-7-11-3 11-7 11-4-10-5-15C10 21 8 13 13 9z" fill="#fff" /><circle cx="30" cy="16" r="4" fill="#c8452f" stroke="none" /></>),
  dizzy: (<path d="M24 24c0-3 5-3 5 1 0 5-9 6-11 0-2-8 8-13 15-8 8 7 3 20-8 21C12 39 6 27 11 16" />),
  tomato: (<><circle cx="24" cy="28" r="14" fill="#d8432f" /><path d="M24 15l-7-3 5 7M24 15l7-3-5 7M24 15V8" fill="#3f8a4a" /></>),
  cheese: (<><path d="M5 27L34 11c5 1 9 7 9 16z" fill="#ffe58a" /><path d="M5 27h38v11H5z" fill="#ffd34d" /><circle cx="17" cy="32" r="2" /><circle cx="31" cy="33" r="2.500" /></>),
  chess: (<><path d="M14 41h22M17 41c0-9 5-11 5-17l-7 3-3-4 7-10 1-5 4 4c8 1 11 9 10 17-1 5-2 8-1 12z" fill="#fff" /><path d="M22 16h.1" strokeWidth="3" /></>),
  tart: (<><path d="M7 22h34l-5 17H12z" fill={CRUST} /><ellipse cx="24" cy="22" rx="17" ry="7" fill="#ffd34d" /><path d="M16 21h5M25 24h6M26 19h4" stroke={COFFEE} strokeWidth="3" /></>),
};

const LINE: Partial<Record<IconName, LucideIcon>> = {
  water: GlassWater, beer: Beer, sandwich: Sandwich, soup: Soup, fish: Fish, cake: CakeSlice, pot: CookingPot, wine: Wine, stack: Layers, sweet: Candy,
  ticket: Ticket, roundTrip: Repeat, card: CreditCard, calendar: CalendarDays, clock: Clock, receipt: Receipt, map: Map, plane: Plane, city: Landmark, train: TrainFront,
  balcony: Flower2, elevator: Building2, garage: Car, kitchen: Refrigerator, ac: AirVent, heating: Heater, bed: BedDouble, bath: Bath, washer: WashingMachine,
  bandage: Bandage, sun: Sun, thermometer: Thermometer, toothbrush: Brush, toothpaste: Pipette, syrup: PillBottle, eye: Eye, cream: Milk, bug: Bug,
  apple: Apple, eggs: Egg, lettuce: Salad, milk: Milk, chicken: Drumstick, carrot: Carrot, loaf: Wheat, bag: ShoppingBag,
  numberTicket: Tickets, stamp: Stamp, appointment: CalendarCheck, form: FileText, birth: Baby, address: House, taxNumber: Hash, translation: Languages,
  allergy: Flower, cough: Wind, cooking: ChefHat, music: Music, painting: Paintbrush, reading: BookOpen, travel: Luggage, cycling: Bike,
  movies: Clapperboard, hiking: Footprints, photo: Camera,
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
