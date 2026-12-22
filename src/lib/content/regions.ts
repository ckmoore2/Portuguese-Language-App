import type { MissionType, Region } from "@/lib/domain";

export interface RegionProfile {
  id: Region;
  name: string;
  summary: string;
  accent: string;
  localWords: ReadonlyArray<{ pt: string; en: string }>;
  /** Where each mission is set, so the same game feels local. */
  settings: Record<MissionType, string>;
}

export const REGION_PROFILES: Record<Region, RegionProfile> = {
  lisbon: {
    id: "lisbon",
    name: "Lisbon and Cascais",
    summary: "The capital and its coast, on one shared transit card.",
    accent: "Close to what you hear on national TV. Unstressed vowels nearly vanish in fast speech.",
    localWords: [
      { pt: "uma bica", en: "an espresso" },
      { pt: "uma imperial", en: "a small draft beer" },
    ],
    settings: {
      cascading_cafe: "A pastelaria in Campo de Ourique, just before lunch.",
      transit_ticket: "The ticket window at Cais do Sodré, where the Cascais line starts.",
      apartment_viewing: "A call with a landlord about a place in Lisbon.",
      pharmacy_visit: "A neighborhood pharmacy in Lisbon.",
      market_day: "A neighborhood market in Lisbon.",
      service_desk: "A public service counter in Lisbon.",
      health_center: "The front desk at a public health center in Lisbon.",
      meeting_people: "A get-together with new neighbors in Lisbon.",
    },
  },
  porto: {
    id: "porto",
    name: "Porto and the North",
    summary: "Granite, hills, and its own words for coffee and beer.",
    accent: "Many northern speakers say v like b, so vinho can sound like “binho”.",
    localWords: [
      { pt: "um cimbalino", en: "an espresso (traditional; um café always works)" },
      { pt: "um fino", en: "a small draft beer" },
      { pt: "uma cruzeta", en: "a clothes hanger" },
    ],
    settings: {
      cascading_cafe: "A confeitaria in Bonfim, mid-morning.",
      transit_ticket: "The counter at Trindade station.",
      apartment_viewing: "A call with a landlord about a place in Porto.",
      pharmacy_visit: "A neighborhood pharmacy in Porto.",
      market_day: "The Mercado do Bolhão in Porto.",
      service_desk: "A public service counter in Porto.",
      health_center: "The front desk at a public health center in Porto.",
      meeting_people: "A get-together with new neighbors in Porto.",
    },
  },
  setubal: {
    id: "setubal",
    name: "Setúbal and Costa Azul",
    summary: "A working port south of Lisbon, known for fried cuttlefish.",
    accent: "Older local speakers are known for a strong, throaty r.",
    localWords: [
      { pt: "choco frito", en: "fried cuttlefish" },
      { pt: "uma imperial", en: "a small draft beer" },
    ],
    settings: {
      cascading_cafe: "A café near the Mercado do Livramento.",
      transit_ticket: "The ticket window at Setúbal station.",
      apartment_viewing: "A call with a landlord about a place in Setúbal.",
      pharmacy_visit: "A neighborhood pharmacy in Setúbal.",
      market_day: "A fruit stall in Setúbal.",
      service_desk: "A public service counter in Setúbal.",
      health_center: "The front desk at a public health center in Setúbal.",
      meeting_people: "A get-together with new neighbors in Setúbal.",
    },
  },
  coimbra: {
    id: "coimbra",
    name: "Coimbra and Central Portugal",
    summary: "The old university city, halfway between Lisbon and Porto.",
    accent: "Often described as clear and easy to follow, which helps when you are starting out.",
    localWords: [{ pt: "um fino", en: "a small draft beer" }],
    settings: {
      cascading_cafe: "A café near Praça da República.",
      transit_ticket: "The ticket window at Coimbra-B station.",
      apartment_viewing: "A call with a landlord about a place in Coimbra.",
      pharmacy_visit: "A neighborhood pharmacy in Coimbra.",
      market_day: "A neighborhood market in Coimbra.",
      service_desk: "A public service counter in Coimbra.",
      health_center: "The front desk at a public health center in Coimbra.",
      meeting_people: "A get-together with new neighbors in Coimbra.",
    },
  },
  algarve: {
    id: "algarve",
    name: "Algarve and Faro",
    summary: "The southern coast, where staff may switch to English unless you keep going.",
    accent: "Final vowels are often dropped, so words can sound clipped.",
    localWords: [{ pt: "uma imperial", en: "a small draft beer" }],
    settings: {
      cascading_cafe: "A pastelaria in the old center of Faro.",
      transit_ticket: "The ticket window at Faro station.",
      apartment_viewing: "A call with a landlord about a place near Faro.",
      pharmacy_visit: "A neighborhood pharmacy in Faro.",
      market_day: "A neighborhood market in Faro.",
      service_desk: "A public service counter in Faro.",
      health_center: "The front desk at a public health center in Faro.",
      meeting_people: "A get-together with new neighbors in Faro.",
    },
  },
};
