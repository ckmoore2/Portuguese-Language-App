import { ConceptArt } from "./ConceptArt";
import { watercolorCell } from "@/lib/content/watercolors";
import {
  Angry, Annoyed, Armchair, ArrowRight, Award, Ban, Banknote, BatteryFull, Bell, Binoculars,
  BrickWall, BusFront, Cable, CalendarClock, CalendarMinus, CalendarPlus, CalendarRange, CalendarSync, CandyOff, CardSim,
  Check, CircleDashed, CirclePlus, CircleQuestionMark, CircuitBoard, Clock3, Cloud, CloudFog, CloudLightning, CloudRain,
  Coffee, Construction, CupSoda, DoorClosed, DoorOpen, Droplets, Ear, FastForward, Fence, FilePenLine,
  Files, Flame, Folder, Frame, Frown, Gavel, Ghost, Gift, GitFork, Guitar,
  Hammer, Hand, HandCoins, HandGrab, HandHelping, Heart, HeartCrack, Heater, Hourglass, Infinity,
  Info, Key, LayoutGrid, Library, LifeBuoy, Lightbulb, Lock, Magnet, MapPin, MapPinned,
  Maximize2, MessageSquare, MessagesSquare, Monitor, MoonStar, MoveHorizontal, Newspaper, Palette, PersonStanding, PhoneCall,
  Pill, Pizza, PlaneLanding, Puzzle, Quote, Rabbit, ReceiptEuro, RectangleEllipsis, RefreshCcw, Replace,
  Ruler, Search, Send, Signature, Signpost, Smile, Snowflake, Sofa, Sparkles, Speech,
  Split, SquareParking, Stethoscope, Store, Sunrise, Tag, Target, ThermometerSnowflake, ThermometerSun, ThumbsUp,
  Timer, Trees, TrendingUp, Truck, Turtle, Umbrella, UserKey, UserPlus, UserX, Vault,
  Waves, Wifi, WifiOff, Wind, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { ItemArt } from "@/components/games/ItemArt";
import { ART_PICTURES, type ArtPicture, type PictureName, type TileIcon } from "@/lib/content/pictures";

const INK = "#12211d", WATER = "#8fb3dc", WOOD = "#d79a45", METAL = "#dfe5e8", RED = "#c8452f";

/** Drawn here because the icon set has no plain version of them. */
const DRAWN: Partial<Record<TileIcon, ReactNode>> = {
  plate: (<><circle cx="24" cy="24" r="19" fill="#fff" /><circle cx="24" cy="24" r="11" fill={WATER} fillOpacity=".35" /></>),
  knife: (<><path d="M21 27V5c7 3 9 12 7 22z" fill={METAL} /><path d="M21 27h7v14a3.500 3.500 0 0 1-7 0z" fill={WOOD} /></>),
  fork: (<path d="M16 5v11c0 5 3 7 6 8v17a2 2 0 0 0 4 0V24c3-1 6-3 6-8V5M21.300 5v11M26.700 5v11" />),
  spoon: (<><ellipse cx="24" cy="13" rx="7.500" ry="9.500" fill={METAL} /><path d="M24 23v20" strokeWidth="4" /></>),
  stove: (<><rect x="7" y="6" width="34" height="36" rx="2" fill="#fff" /><path d="M7 16h34" /><path d="M13 11h.1M20 11h.1M28 11h.1M35 11h.1" strokeWidth="4" /><rect x="13" y="22" width="22" height="14" rx="1" fill={WOOD} fillOpacity=".5" /></>),
  napkin: (<><path d="M8 8h32v22L30 40H8z" fill="#fff" /><path d="M40 30H30v10" /><path d="M13 13h22v13M13 13v22h12" stroke={RED} strokeDasharray="3 3" /></>),
  faucet: (<><path d="M6 17h20c9 0 13 5 13 13h-8c0-3-2-5-5-5H6z" fill={METAL} /><path d="M18 17V9M11 9h14" /><path d="M35 35c-5 6 5 6 0 0z" fill={WATER} /></>),
  pipe: (<><path d="M6 9h16c8 0 14 6 14 14v18H25V24c0-3-1-4-4-4H6z" fill={METAL} /><path d="M12 7v15M23 34h15" strokeWidth="4" /></>),
  outlet: (<><rect x="6" y="6" width="36" height="36" rx="5" fill="#fff" /><circle cx="24" cy="24" r="13" fill={METAL} /><path d="M18 24h.1M30 24h.1" strokeWidth="5" /></>),
  sleepy: (<path d="M6 26h13L6 42h13M22 15h10L22 28h10M35 5h7l-7 9h7" strokeWidth="3" />),
  table: (<><path d="M4 14h40v6H4z" fill={WOOD} /><path d="M9 20v21M39 20v21" strokeWidth="4" /></>),
  chair: (<><path d="M12 5h5v20h19v6H12z" fill={WOOD} /><path d="M14 31v12M34 31v12" strokeWidth="4" /></>),
  window: (<><rect x="8" y="5" width="32" height="34" fill={WATER} fillOpacity=".6" /><path d="M24 5v34M8 22h32M4 42h40" /></>),
  floor: (<><path d="M12 12h24l9 26H3z" fill={WOOD} /><path d="M20 12l-4 26M28 12l4 26M8.500 22h31M6 30h36" /></>),
  mirror: (<><ellipse cx="24" cy="21" rx="14" ry="17" fill={WATER} fillOpacity=".5" /><path d="M17 20l7-8M20 26l10-12M16 43h16M24 38v5" /></>),
  drawer: (<><rect x="7" y="5" width="34" height="38" fill={WOOD} fillOpacity=".5" /><path d="M7 17h34" /><path d="M4 21h40v13H4z" fill={WOOD} /><path d="M20 27h8M21 11h6" strokeWidth="3" /></>),
  rug: (<><rect x="8" y="12" width="32" height="24" fill={RED} fillOpacity=".75" /><path d="M24 16l9 8-9 8-9-8z" fill="#ffd34d" /><path d="M8 14H4M8 20H4M8 28H4M8 34H4M40 14h4M40 20h4M40 28h4M40 34h4" /></>),
};

const LINE: Partial<Record<TileIcon, LucideIcon>> = {
  Angry, Annoyed, Armchair, ArrowRight, Award, Ban, Banknote, BatteryFull, Bell, Binoculars,
  BrickWall, BusFront, Cable, CalendarClock, CalendarMinus, CalendarPlus, CalendarRange, CalendarSync, CandyOff, CardSim,
  Check, CircleDashed, CirclePlus, CircleQuestionMark, CircuitBoard, Clock3, Cloud, CloudFog, CloudLightning, CloudRain,
  Coffee, Construction, CupSoda, DoorClosed, DoorOpen, Droplets, Ear, FastForward, Fence, FilePenLine,
  Files, Flame, Folder, Frame, Frown, Gavel, Ghost, Gift, GitFork, Guitar,
  Hammer, Hand, HandCoins, HandGrab, HandHelping, Heart, HeartCrack, Heater, Hourglass, Infinity,
  Info, Key, LayoutGrid, Library, LifeBuoy, Lightbulb, Lock, Magnet, MapPin, MapPinned,
  Maximize2, MessageSquare, MessagesSquare, Monitor, MoonStar, MoveHorizontal, Newspaper, Palette, PersonStanding, PhoneCall,
  Pill, Pizza, PlaneLanding, Puzzle, Quote, Rabbit, ReceiptEuro, RectangleEllipsis, RefreshCcw, Replace,
  Ruler, Search, Send, Signature, Signpost, Smile, Snowflake, Sofa, Sparkles, Speech,
  Split, SquareParking, Stethoscope, Store, Sunrise, Tag, Target, ThermometerSnowflake, ThermometerSun, ThumbsUp,
  Timer, Trees, TrendingUp, Truck, Turtle, Umbrella, UserKey, UserPlus, UserX, Vault,
  Waves, Wifi, WifiOff, Wind, Wrench, Zap,
};

/** The picture on a card or tile. The word is always beside it, so it's hidden from screen readers. */

export function TilePicture({ name, size = 56, localImage }: { localImage?: string; name: PictureName; size?: number }) {
  const art = watercolorCell(name);
  if (!localImage && art) {
    const { cell, src } = art;
    return <span aria-hidden className="watercolor" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={1254} height={1254}
        style={{ left: -(cell % 3) * 100 + "%", top: -Math.floor(cell / 3) * 100 + "%" }} />
    </span>;
  }
  if (localImage || name in ART_PICTURES) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={localImage ?? ART_PICTURES[name as ArtPicture]}
        alt=""
        width={size}
        height={size}
        className="aspect-square max-w-full shrink-0 rounded-md object-contain mix-blend-multiply"
        aria-hidden
      />
    );
  }
  if (name.startsWith("concept:")) return <ConceptArt name={name.slice(8)} size={size} />;
  const drawn = DRAWN[name as TileIcon];
  if (drawn) {
    return <svg viewBox="0 0 48 48" width={size} height={size} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="shrink-0" aria-hidden>{drawn}</svg>;
  }
  const Icon = LINE[name as TileIcon];
  return Icon ? <Icon size={size * 0.85} strokeWidth={1.6} color={INK} className="shrink-0" aria-hidden /> : <ItemArt icon={name as Exclude<PictureName, TileIcon | ArtPicture | `concept:${string}`>} size={size} />;
}
