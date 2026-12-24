import type { MissionType, Region } from "@/lib/domain";
import type { IconName } from "@/lib/game/types";

/** Central paths for bespoke illustrations stored under public/images/. */
export const HERO_IMAGE = "/images/hero-lisbon-kiosk.jpg";

export const REGION_IMAGES: Record<Region, string> = {
  lisbon: "/images/region-lisbon.jpg",
  porto: "/images/region-porto.jpg",
  setubal: "/images/region-setubal.jpg",
  coimbra: "/images/region-coimbra.jpg",
  algarve: "/images/region-algarve.jpg",
};

export const MISSION_IMAGES: Partial<Record<MissionType, string>> = {
  cascading_cafe: "/images/mission-cascading-cafe.jpg",
  transit_ticket: "/images/mission-transit-ticket.jpg",
  market_day: "/images/mission-market-day.jpg",
  pharmacy_visit: "/images/mission-pharmacy-visit.jpg",
  apartment_viewing: "/images/mission-apartment-viewing.jpg",
  meeting_people: "/images/mission-meeting-people.jpg",
};

/** Illustrated menu item art keyed by IconName, falling back to drawn SVG or Lucide icons in ItemArt. */
export const ITEM_IMAGES: Partial<Record<IconName, string>> = {
  espresso: "/images/item-cafe.jpg",
  tallGlass: "/images/item-galao.jpg",
  tart: "/images/item-pastel-nata.jpg",
  melt: "/images/item-tosta-mista.jpg",
  juice: "/images/item-sumo-laranja.jpg",
  soup: "/images/item-sopa-dia.jpg",
  milkyCup: "/images/item-meia-de-leite.jpg",
  toast: "/images/item-torrada.jpg",
};

export const AVATAR_IDS = ["avatar-1", "avatar-2", "avatar-3", "avatar-4"] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const AVATAR_OPTIONS: ReadonlyArray<{ id: AvatarId; src: string; label: string }> = [
  { id: "avatar-1", src: "/images/avatar-1.jpg", label: "Woman in yellow headwrap" },
  { id: "avatar-2", src: "/images/avatar-2.jpg", label: "Man with glasses and terracotta overshirt" },
  { id: "avatar-3", src: "/images/avatar-3.jpg", label: "Woman with locs in kiosk-green sweater" },
  { id: "avatar-4", src: "/images/avatar-4.jpg", label: "Man in kiosk-green jacket" },
];

export const AVATAR_IMAGES = AVATAR_OPTIONS.map((option) => option.src);

export function avatarSrc(id: AvatarId | null | undefined): string {
  return AVATAR_OPTIONS.find((option) => option.id === id)?.src ?? AVATAR_OPTIONS[0].src;
}

export const BADGE_STAMP_IMAGES = {
  first_day: "/images/badge-first-day.jpg",
  streak: "/images/badge-streak.jpg",
  voice: "/images/badge-voice.jpg",
  mastery: "/images/badge-mastery.jpg",
} as const;

export function badgeStampFor(badgeId: string): string {
  if (badgeId === "first_day" || badgeId === "logins_7" || badgeId === "logins_30") return BADGE_STAMP_IMAGES.first_day;
  if (badgeId.startsWith("streak_") || badgeId.startsWith("game") || badgeId.startsWith("win_")) return BADGE_STAMP_IMAGES.streak;
  if (badgeId === "voice_7") return BADGE_STAMP_IMAGES.voice;
  return BADGE_STAMP_IMAGES.mastery;
}
