import type { Region } from "@/lib/domain";
import type { Example } from "./lessons";

export interface Fact {
  id: string;
  title: string;
  body: string;
  phrase: Example;
  sources: ReadonlyArray<{ label: string; url: string }>;
  regions?: readonly Region[];
}

/** Date every source below was last read. Rules and prices change: re-check before relying on them. */
export const FACTS_CHECKED_ON = "2026-12-21";

export const FACTS: readonly Fact[] = [
  {
    id: "nif",
    title: "The nine-digit number you'll need first",
    body: "Contracts, bank accounts and tax all ask for a NIF, your tax number. Applying is free. Government pages disagree on whether a non-resident must name a tax representative to get one, so ask the tax office about your case before paying a service to do it.",
    phrase: { pt: "Queria pedir o NIF.", en: "I'd like to apply for a tax number." },
    sources: [
      { label: "gov.pt: NIF and NISS for foreigners", url: "https://www.gov.pt/guias/como-pedir-o-nif-e-o-niss-para-pessoas-estrangeiras-em-portugal" },
      { label: "Tax authority: NIF for non-residents", url: "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Assignment_of_tax_id_number_to_foreign_citizens.pdf" },
    ],
  },
  {
    id: "emergency",
    title: "Two numbers to save today",
    body: "Dial 112 in an emergency; the call is free. For health advice that isn't an emergency, SNS 24 answers on 808 24 24 24.",
    phrase: { pt: "É uma emergência.", en: "It's an emergency." },
    sources: [{ label: "gov.pt: emergency contacts", url: "https://www.gov.pt/en/guias/contactos-de-emergencia-em-portugal" }],
  },
  {
    id: "couvert",
    title: "Bread you didn't order",
    body: "Bread, olives and cheese may land on your table before you order. By law a restaurant can't charge for this couvert unless you asked for it or used it. Don't want it? Say so before you touch it.",
    phrase: { pt: "Não pedimos o couvert.", en: "We didn't order the couvert." },
    sources: [{ label: "DECO Proteste: restaurant charges", url: "https://www.deco.proteste.pt/familia-consumo/ferias-lazer/noticias/restaurantes-regras-cobranca-entradas-gelo-copos-agua" }],
  },
  {
    id: "deposit",
    title: "How much a landlord can ask up front",
    body: "The security deposit, a caução, is capped at two months' rent, and rent paid in advance at two more. In a tight market some landlords still ask for more.",
    phrase: { pt: "Quanto é a caução?", en: "How much is the deposit?" },
    sources: [
      { label: "DECO Proteste: renting rights", url: "https://www.deco.proteste.pt/dinheiro/arrendamento/noticias/arrendamento-use-o-formulario-para-pedir-o-rabc" },
      { label: "idealista: advance rent", url: "https://www.idealista.pt/news/node/65731" },
    ],
  },
  {
    id: "t_numbers",
    title: "What T2 means in a listing",
    body: "The number after the T counts bedrooms. A T0 is a studio, a T1 has one bedroom, and a T2 has two, plus a living room.",
    phrase: { pt: "Quantos quartos tem?", en: "How many bedrooms does it have?" },
    sources: [{ label: "Imovirtual: apartment types", url: "https://www.imovirtual.com/noticias/?p=4344" }],
  },
  {
    id: "discrimination",
    title: "If you're treated differently because of race",
    body: "Law 93/2017 bans discrimination based on race, color, nationality or origin. Complaints go to a commission called the CICDR, but 2026 press reports say it has a backlog and hasn't been issuing penalties. If it's a crime, go to the police, and keep your own dated notes.",
    phrase: { pt: "Queria apresentar uma queixa.", en: "I'd like to file a complaint." },
    sources: [
      { label: "ePortugal: filing with the CICDR", url: "https://eportugal.gov.pt/servicos/apresentar-uma-queixa-a-comissao-para-a-igualdade-e-contra-a-discriminacao-racial" },
      { label: "Executive Digest: the 2026 backlog", url: "https://executivedigest.sapo.pt/comissao-contra-a-discriminacao-racial-tem-quase-50-queixas-por-analisar-presidente-acusa-psd-de-bloquear-funcionamento/" },
    ],
  },
  {
    id: "mocambo",
    title: "Madragoa used to be Mocambo",
    body: "The Lisbon neighborhood now called Madragoa was once the Bairro do Mocambo, a center of African life in the city from the 1500s. The tourist board maps it on an African Lisbon route.",
    phrase: { pt: "Gostava de conhecer a história africana de Lisboa.", en: "I'd like to learn about Lisbon's African history." },
    regions: ["lisbon", "setubal"],
    sources: [{ label: "Visit Lisboa: African Lisbon", url: "https://www.visitlisboa.com/en/lisbon-stories/17-ruta-lisboa-africana/pois" }],
  },
  {
    id: "african_lisbon_tour",
    title: "A walk through Black Lisbon",
    body: "Naky Gaglo, originally from Togo, researched the city's African past and turned it into the African Lisbon Tour. It's a history lesson, and an easy way to meet other people from the diaspora.",
    phrase: { pt: "A que horas começa a visita?", en: "What time does the tour start?" },
    regions: ["lisbon", "setubal"],
    sources: [{ label: "Lonely Planet: African Lisbon", url: "https://www.lonelyplanet.com/articles/walking-tour-african-lisbon-history" }],
  },
  {
    id: "navegante",
    title: "One card for trains, trams and ferries",
    body: "Load tickets or pay-as-you-go credit, called zapping, onto a Navegante card. It works across Lisbon's metro, buses, ferries and commuter trains, including the Cascais and Sado lines. Validate before every trip.",
    phrase: { pt: "Onde posso carregar o cartão?", en: "Where can I top up the card?" },
    regions: ["lisbon", "setubal"],
    sources: [
      { label: "Metro de Lisboa: Navegante card", url: "https://www.metrolisboa.pt/en/?p=60922" },
      { label: "CP: Lisbon urban trains", url: "https://www.cp.pt/passageiros/en/train-times/Prices/reusable-cards-vv" },
    ],
  },
  {
    id: "andante",
    title: "Tap in Porto, then tap again",
    body: "Porto's Andante card covers metro, city buses and urban trains. Validate at the start, and again every time you change line or vehicle.",
    phrase: { pt: "Onde valido o cartão?", en: "Where do I validate the card?" },
    regions: ["porto"],
    sources: [{ label: "Andante: how it works", url: "https://andante.pt/en/purchase/porto/" }],
  },
  {
    id: "beer_words",
    title: "The same beer has two names",
    body: "A small draft beer is um fino in Porto and Coimbra, and uma imperial in Lisbon and the south. Mixing them up is harmless, but the local word gets a smile.",
    phrase: { pt: "Era um fino, se faz favor.", en: "A small draft beer, please." },
    regions: ["porto", "coimbra"],
    sources: [{ label: "Super Bock: draft beer facts", url: "https://www.superbock.pt/en/world-of-beer/beer-culture/articles/draft-beer-or-tap-beer-6-fun-facts-about-beer-on-tap" }],
  },
  {
    id: "choco",
    title: "Setúbal runs on cuttlefish",
    body: "People travel to Setúbal for choco frito: strips of cuttlefish, breaded and fried, usually with fries and lemon. You'll find cuttlefish on menus down in the Algarve too.",
    phrase: { pt: "Queria um prato de choco frito.", en: "I'd like a plate of fried cuttlefish." },
    regions: ["setubal", "algarve"],
    sources: [
      { label: "Visit Lisboa: choco frito", url: "https://www.visitlisboa.com/pt-pt/locais/choco-frito-de-setubal" },
      { label: "Michelin Guide: choco", url: "https://guide.michelin.com/pt/pt_PT/article/dining-out/choco-de-petisco-a-prato-principal-do-sado-ao-algarve" },
    ],
  },
];

/** Local facts first, then the national ones. */
export function factsForRegion(region: Region): Fact[] {
  return [...FACTS.filter((f) => f.regions?.includes(region)), ...FACTS.filter((f) => !f.regions)];
}
