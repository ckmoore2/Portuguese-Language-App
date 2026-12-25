import {
  AirVent, Bath, BedDouble, Beer, Bug, Building2, CakeSlice, CalendarDays, Candy, Car, Clock, CookingPot,
  CreditCard, Eye, Fish, Flower2, GlassWater, Heater, Landmark, Layers, Map, Milk, PillBottle, Plane, Receipt, Refrigerator,
  Package, Repeat, Sandwich, Soup, Sun, Thermometer, Ticket, TrainFront, WashingMachine, Wine, Bandage, Pipette, Toothbrush,
  Apple, Baby, Bike, BookOpen, CalendarCheck, Carrot, ChefHat, Clapperboard, Drumstick, Egg, FileText, Flower,
  Footprints, Camera, Hash, House, Languages, Luggage, Music, Paintbrush, Salad, ShoppingBag, Stamp, Tickets, Wheat, Wind,
  AlarmClock, ArrowUp, AtSign, BookUser, Briefcase, Bus, Cake, CornerUpLeft, CornerUpRight, Dog, Flag, Gem, Handshake, IdCard, Mail, Mailbox,
  Moon, PenLine, Presentation, Printer, Shirt, ShowerHead, Smartphone, TreePine, Tv, Undo2, UserRound, Users, Utensils,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { ITEM_IMAGES } from "@/lib/content/assets";
import type { IconName } from "@/lib/game/types";

const COFFEE = "#6b3f22";
const LATTE = "#c99a6b";
const CRUST = "#d79a45";

/** A head and shoulders with the sore spot marked, because stock icons have no "sore throat". */
function Ache({ x, y }: { x: number; y: number }) {
  return (<><circle cx="24" cy="13" r="8" fill="#fff" /><path d="M21 21v4c-7 1-11 5-11 12v6h28v-6c0-7-4-11-11-12v-4" fill="#fff" /><circle cx={x} cy={y} r="4.500" fill="#c8452f" stroke="none" /><path d={`M${x + 7} ${y - 4}l4-2M${x + 7} ${y + 1}h5`} stroke="#c8452f" /></>);
}

const NODES = {
  grandmother: [13, 7], grandfather: [25, 7], aunt: [41, 19], mother: [13, 19], father: [27, 19],
  sister: [7, 31], brother: [7, 31], you: [21, 31], wife: [35, 31], husband: [35, 31], daughter: [21, 43], son: [35, 43],
} as const;
type Relative = keyof typeof NODES;
const MEN: readonly Relative[] = ["grandfather", "father", "brother", "husband", "son"];

/** A family tree with "you" filled in green and the person in question in yellow. Circles are women and squares are men, as in medical family trees. */
function Tree({ at }: { at: readonly Relative[] }) {
  const shown: Relative[] = ["mother", "father", "you", ...at.filter((who) => who !== "mother" && who !== "father")];
  return (
    <>
      <path d="M13 19h14M20 19v6M21 25v6" />
      {at.includes("grandmother") && <path d="M13 7h12M19 7v6h-6v6" />}
      {at.includes("aunt") && <path d="M27 19v-6h14v6" />}
      {(at.includes("sister") || at.includes("brother")) && <path d="M7 31v-6h14" />}
      {(at.includes("wife") || at.includes("husband")) && <path d="M21 31h14" />}
      {(at.includes("daughter") || at.includes("son")) && <path d={at.includes("son") ? "M21 31v6h14v6" : "M21 31v12"} />}
      {shown.map((who) => {
        const [x, y] = NODES[who];
        const fill = who === "you" ? "#17453b" : at.includes(who) ? "#ffd34d" : "#fff";
        return MEN.includes(who) ? <rect key={who} x={x - 4} y={y - 4} width="8" height="8" fill={fill} /> : <circle key={who} cx={x} cy={y} r="4.500" fill={fill} />;
      })}
    </>
  );
}

const CLOTH = "#8fb3dc";

/** Drawn where stock icons can't tell two things apart, such as café drinks that differ only by cup and fill. */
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
  treeMother: <Tree at={["mother"]} />,
  treeFather: <Tree at={["father"]} />,
  treeSister: <Tree at={["sister"]} />,
  treeBrother: <Tree at={["brother"]} />,
  treeWife: <Tree at={["wife"]} />,
  treeHusband: <Tree at={["husband"]} />,
  treeDaughter: <Tree at={["daughter"]} />,
  treeSon: <Tree at={["son"]} />,
  treeGrandparents: <Tree at={["grandmother", "grandfather"]} />,
  treeAunt: <Tree at={["aunt"]} />,
  jacket: (<><path d="M17 7l-9 5-4 20h7v9h26v-9h7l-4-20-9-5-7 6z" fill={CLOTH} /><path d="M24 13v28M11 32V20M37 32V20M16 29h4M28 29h4" /></>),
  sweater: (<><path d="M17 8l-9 4-4 20h7v8h26v-8h7l-4-20-9-4c-2 4-12 4-14 0z" fill={CLOTH} /><path d="M11 36h26M11 32V20M37 32V20M12 24h24M12 28h24" /></>),
  pants: (<><path d="M13 6h22l3 36h-9l-5-24-5 24h-9z" fill={CLOTH} /><path d="M12.500 12h23M24 12v6" /></>),
  dress: (<path d="M17 5v7l3 8-9 22h26l-9-22 3-8V5l-4 6h-6z" fill={CLOTH} />),
  skirt: (<><path d="M16 11h16l8 28H8z" fill={CLOTH} /><path d="M15 16h18M20 22l-3 17M28 22l3 17" /></>),
  shoes: (<><path d="M4 16h10c2 5 7 7 14 8 2 1 2 5 1 6H4z" fill={CLOTH} /><path d="M19 32h10c2 4 7 5 14 6 2 1 2 4 1 5H19z" fill="#fff" /><path d="M4 26h24" /></>),
  boots: (<><path d="M7 7h11v22c4 1 5 4 5 8H7z" fill={CLOTH} /><path d="M27 7h11v22c4 1 5 4 5 8H27z" fill="#fff" /><path d="M5 37h18v4H5zM26 37h18v4H26zM7 12h11M27 12h11" /></>),
  hat: (<><path d="M14 30V17c0-7 20-7 20 0v13" fill={CLOTH} /><ellipse cx="24" cy="31" rx="20" ry="5" fill={CLOTH} /><path d="M14 25c5 3 15 3 20 0" /></>),
  suit: (<><path d="M16 5L6 10v32h36V10L32 5l-8 14z" fill="#6f8792" /><path d="M16 5l8 14 8-14z" fill="#fff" /><path d="M24 19v23M22 9h4l2 5-4 5-4-5z" fill="#c8452f" /><path d="M31 24h5" /></>),
  tie: (<path d="M19 5h10l-2 9 5 21-8 8-8-8 5-21zM21 14h6" fill="#c8452f" />),
  stairs: (<><path d="M5 42h9v-9h9v-9h9v-9h11v27z" fill="#fff" /><path d="M9 22L23 8M15 8h8v8" stroke="#1f55a5" /></>),
  downhill: (<><path d="M5 12l38 26v5H5z" fill="#fff" /><path d="M22 8l16 11M38 11v8h-8" stroke="#1f55a5" /></>),
  bridge: (<><path d="M3 24h42v5H3z" fill="#fff" /><path d="M13 10v30M35 10v30M3 22c5 0 9-6 10-12 3 14 19 14 22 0 1 6 5 12 10 12" /></>),
  trafficLight: (<><rect x="15" y="4" width="18" height="34" rx="4" fill="#fff" /><circle cx="24" cy="11" r="4" fill="#c8452f" /><circle cx="24" cy="21" r="4" /><circle cx="24" cy="31" r="4" /><path d="M24 38v7" /></>),
  crossing: (<><path d="M6 14h36M6 34h36" /><path d="M12 14v20M19 14v20M26 14v20M33 14v20" strokeWidth="4" stroke="#8a9a94" /><path d="M39 40V8M35 12l4-4 4 4" stroke="#1f55a5" /></>),
  tart: (<><path d="M7 22h34l-5 17H12z" fill={CRUST} /><ellipse cx="24" cy="22" rx="17" ry="7" fill="#ffd34d" /><path d="M16 21h5M25 24h6M26 19h4" stroke={COFFEE} strokeWidth="3" /></>),
};

const LINE: Partial<Record<IconName, LucideIcon>> = {
  water: GlassWater, beer: Beer, sandwich: Sandwich, soup: Soup, fish: Fish, cake: CakeSlice, pot: CookingPot, wine: Wine, stack: Layers, sweet: Candy,
  ticket: Ticket, roundTrip: Repeat, card: CreditCard, calendar: CalendarDays, clock: Clock, receipt: Receipt, map: Map, plane: Plane, city: Landmark, train: TrainFront,
  balcony: Flower2, elevator: Building2, garage: Car, kitchen: Refrigerator, ac: AirVent, heating: Heater, bed: BedDouble, bath: Bath, washer: WashingMachine,
  bandage: Bandage, sun: Sun, thermometer: Thermometer, toothbrush: Toothbrush, toothpaste: Pipette, syrup: PillBottle, eye: Eye, cream: Milk, bug: Bug,
  apple: Apple, eggs: Egg, lettuce: Salad, milk: Milk, chicken: Drumstick, carrot: Carrot, loaf: Wheat, bag: ShoppingBag,
  numberTicket: Tickets, stamp: Stamp, appointment: CalendarCheck, form: FileText, birth: Baby, address: House, taxNumber: Hash, translation: Languages,
  allergy: Flower, cough: Wind, cooking: ChefHat, music: Music, painting: Paintbrush, reading: BookOpen, travel: Luggage, cycling: Bike,
  movies: Clapperboard, hiking: Footprints, photo: Camera,
  idCard: IdCard, people: Users, birthday: Cake, flag: Flag, mailbox: Mailbox, phone: Smartphone, atSign: AtSign, briefcase: Briefcase, ring: Gem, passport: BookUser,
  alarm: AlarmClock, shower: ShowerHead, shirt: Shirt, bus: Bus, cutlery: Utensils, dog: Dog, television: Tv, moon: Moon,
  ahead: ArrowUp, turnRight: CornerUpRight, turnLeft: CornerUpLeft, uTurn: Undo2, park: TreePine,
  mail: Mail, printer: Printer, pen: PenLine, boss: UserRound, presentation: Presentation, handshake: Handshake,
};

export function ItemArt({ icon, size = 48 }: { icon: IconName; size?: number }) {
  const image = ITEM_IMAGES[icon];
  if (image) {
    return (
      <Image
        src={image}
        alt=""
        width={size}
        height={size}
        aria-hidden
        className="shrink-0 rounded object-cover mix-blend-multiply"
        style={{ width: size, height: size }}
      />
    );
  }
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
