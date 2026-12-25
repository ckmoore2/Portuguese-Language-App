import type { IconName } from "@/lib/game/types";

/** Pictures only the card and tile games use. Lowercase ones are drawn in TilePicture; the rest are Lucide icons. */
export type TileIcon =
  | "plate" | "knife" | "fork" | "spoon" | "stove" | "napkin" | "faucet" | "pipe" | "sleepy"
  | "table" | "chair" | "window" | "floor" | "mirror" | "drawer" | "rug" | "outlet"
  | "Angry" | "Annoyed" | "Armchair" | "ArrowRight" | "Award" | "Ban" | "Banknote" | "BatteryFull" | "Bell"
  | "Binoculars" | "BrickWall" | "BusFront" | "Cable" | "CalendarClock" | "CalendarMinus" | "CalendarPlus" | "CalendarRange" | "CalendarSync"
  | "CandyOff" | "CardSim" | "Check" | "CircleDashed" | "CirclePlus" | "CircleQuestionMark" | "CircuitBoard" | "Clock3" | "Cloud"
  | "CloudFog" | "CloudLightning" | "CloudRain" | "Coffee" | "Construction" | "CupSoda" | "DoorClosed" | "DoorOpen" | "Droplets"
  | "Ear" | "FastForward" | "Fence" | "FilePenLine" | "Files" | "Flame" | "Folder" | "Frame" | "Frown"
  | "Gavel" | "Ghost" | "Gift" | "GitFork" | "Guitar" | "Hammer" | "Hand" | "HandCoins" | "HandGrab"
  | "HandHelping" | "Heart" | "HeartCrack" | "Heater" | "Hourglass" | "Infinity" | "Info" | "Key" | "LayoutGrid"
  | "Library" | "LifeBuoy" | "Lightbulb" | "Lock" | "Magnet" | "MapPin" | "MapPinned" | "Maximize2" | "MessageSquare"
  | "MessagesSquare" | "Monitor" | "MoonStar" | "MoveHorizontal" | "Newspaper" | "Palette" | "PersonStanding" | "PhoneCall" | "Pill"
  | "Pizza" | "PlaneLanding" | "Puzzle" | "Quote" | "Rabbit" | "ReceiptEuro" | "RectangleEllipsis" | "RefreshCcw" | "Replace"
  | "Ruler" | "Search" | "Send" | "Signature" | "Signpost" | "Smile" | "Snowflake" | "Sofa" | "Sparkles"
  | "Speech" | "Split" | "SquareParking" | "Stethoscope" | "Store" | "Sunrise" | "Tag" | "Target" | "ThermometerSnowflake"
  | "ThermometerSun" | "ThumbsUp" | "Timer" | "Trees" | "TrendingUp" | "Truck" | "Turtle" | "Umbrella" | "UserKey"
  | "UserPlus" | "UserX" | "Vault" | "Waves" | "Wifi" | "WifiOff" | "Wind" | "Wrench" | "Zap";
/** Bespoke watercolor illustrations saved in public/images/tiles/ for the Illustrated deck. */
export const ART_PICTURES = {
  art_coffee: "/images/tiles/coffee.jpg",
  art_house: "/images/tiles/house.jpg",
  art_morning: "/images/tiles/morning.jpg",
  art_bread: "/images/tiles/bread.jpg",
  art_sun: "/images/tiles/sun.jpg",
  art_sea: "/images/tiles/sea.jpg",
  art_book: "/images/tiles/book.jpg",
  art_key: "/images/tiles/key.jpg",
  art_tram: "/images/tiles/tram.jpg",
  art_garden: "/images/tiles/garden.jpg",
} as const;
export type ArtPicture = keyof typeof ART_PICTURES;
export type PictureName = IconName | TileIcon | ArtPicture | `concept:${string}`;

/**
 * The picture for each word and sentence in the card and tile games, by id. Mission words bring their own.
 * Words that name no object get a symbol. No two in one deck are the same, or the pictures would mislead.
 */
export const PICTURES: Readonly<Record<string, PictureName | undefined>> = {
  "bank:prato": "plate", "bank:copo": "water", "bank:faca": "knife", "bank:garfo": "fork", "bank:colher": "spoon", "bank:panela": "pot", "bank:frigorifico": "kitchen", "bank:fogao": "stove", "bank:chavena": "Coffee", "bank:guardanapo": "napkin",
  "bank:sol": "art_sun", "bank:chover": "CloudRain", "bank:vento": "Wind", "bank:frio": "ThermometerSnowflake", "bank:calor": "ThermometerSun", "bank:guarda_chuva": "Umbrella", "bank:nuvem": "Cloud", "bank:trovoada": "CloudLightning", "bank:nevoeiro": "CloudFog", "bank:neve": "Snowflake",
  "bank:ontem": "CalendarMinus", "bank:amanha": "CalendarPlus", "bank:agora": "Timer", "bank:sempre": "Infinity", "bank:nunca": "Ban", "bank:as_vezes": "CircleDashed", "bank:todos_os_dias": "calendar", "bank:de_manha": "art_morning", "bank:a_tarde": "Clock3", "bank:a_noite": "MoonStar",
  "bank:torneira": "faucet", "bank:cano": "pipe", "bank:fuga_de_agua": "Droplets", "bank:esquentador": "Flame", "bank:lampada": "Lightbulb", "bank:tomada": "outlet", "bank:quadro_eletrico": "CircuitBoard", "bank:fechadura": "Lock", "bank:canalizador": "Wrench", "bank:eletricista": "Zap",
  "bank:contente": "Smile", "bank:cansado": "Sofa", "bank:preocupado": "Frown", "bank:zangado": "Angry", "bank:orgulhoso": "Award", "bank:com_fome": "Pizza", "bank:com_sede": "CupSoda", "bank:com_sono": "sleepy", "bank:com_pressa": "Rabbit", "bank:com_medo": "Ghost",
  "bank:no_entanto": "Split", "bank:por_isso": "ArrowRight", "bank:apesar_de": "Fence", "bank:alem_disso": "CirclePlus", "bank:ou_seja": "Quote", "bank:pelo_menos": "Ruler", "bank:de_repente": "Bell", "bank:por_enquanto": "Hourglass", "bank:assim_que": "FastForward", "bank:em_vez_de": "Replace",
  "bank:s_mesa": "table", "bank:s_cadeira": "chair", "bank:s_cama": "bed", "bank:s_janela": "window",
  "bank:s_porta": "DoorClosed", "bank:s_parede": "BrickWall", "bank:s_espelho": "mirror", "bank:s_gaveta": "drawer",
  "bank:mesa": "table", "bank:cadeira": "chair", "bank:cama": "bed", "bank:janela": "window", "bank:porta": "DoorClosed", "bank:parede": "BrickWall", "bank:chao": "floor", "bank:espelho": "mirror", "bank:gaveta": "drawer", "bank:tapete": "rug",
  "bank:carregador": "Cable", "bank:palavra_passe": "RectangleEllipsis", "bank:ecra": "Monitor", "bank:rede": "Wifi", "bank:aplicacao": "LayoutGrid", "bank:bateria": "BatteryFull", "bank:fatura": "ReceiptEuro", "bank:tarifario": "CardSim", "bank:mensagem": "MessageSquare", "bank:chamada": "PhoneCall",
  "bank:passadeira": "crossing", "bank:passeio": "hiking", "bank:rotunda": "RefreshCcw", "bank:peao": "PersonStanding", "bank:esquina": "Signpost", "bank:paragem": "BusFront", "bank:miradouro": "Binoculars", "bank:estacionamento": "SquareParking", "bank:obras": "Construction", "bank:subida": "TrendingUp",
  "bank:prazo": "CalendarClock", "bank:assinatura": "Signature", "bank:requerimento": "form", "bank:multa": "Gavel", "bank:imposto": "city", "bank:renovacao": "CalendarSync", "bank:salario": "Banknote", "bank:caucao": "Vault", "bank:senhorio": "UserKey", "bank:renda": "HandCoins",
  "bank:dar_jeito": "Puzzle", "bank:fazer_falta": "UserX", "bank:dar_uma_volta": "Trees", "bank:estar_farto": "Annoyed", "bank:ficar_com": "HandGrab", "bank:meter_conversa": "MessagesSquare", "bank:desenrascar_se": "LifeBuoy", "bank:ter_saudades": "Heart", "bank:por_a_mesa": "cutlery", "bank:levar_a_mal": "HeartCrack",
  "bank:s_queria_cafe": "art_coffee", "bank:s_perto_da_praia": "art_house", "bank:s_nao_falo_bem": "translation", "bank:s_abre_o_banco": "city", "bank:s_onde_fica": "Pill", "bank:s_dois_filhos": "birth", "bank:s_ao_domingo": "soup", "bank:s_quanto_custa": "art_book",
  "bank:s_perdi_o_comboio": "train", "bank:s_quando_era_crianca": "address", "bank:s_ja_fui_ao_porto": "MapPin", "bank:s_a_espera": "BusFront", "bank:s_tenho_de_ir": "clock", "bank:s_se_chover": "Umbrella", "bank:s_vizinha": "travel", "bank:s_esqueci_me": "art_key",
  "bank:s_embora": "MoonStar", "bank:s_assim_que": "MessageSquare", "bank:s_se_tivesse": "Guitar", "bank:s_e_importante": "Files", "bank:s_apesar_do_frio": "hiking", "bank:s_nao_me_lembro": "Signpost", "bank:s_quanto_mais": "Ear", "bank:s_fui_eu": "cake",
  "bank:s_pagar_com_cartao": "card", "bank:s_a_conta": "ReceiptEuro", "bank:s_estou_so_a_ver": "eye", "bank:s_pode_repetir": "Turtle", "bank:s_tem_mesa": "cutlery", "bank:s_a_que_horas_chega": "alarm", "bank:s_sou_de": "flag", "bank:s_esta_ocupado": "Armchair",
  "bank:s_marcar_consulta": "Stethoscope", "bank:s_ha_quanto_tempo": "calendar", "bank:s_mudei_me": "Truck", "bank:s_a_internet": "WifiOff", "bank:s_costumo": "briefcase", "bank:s_preciso_de_ajuda": "FilePenLine", "bank:s_a_renda": "Lightbulb", "bank:s_gostava_de": "Heater",
  "opposite:aberto": "Store", "opposite:caro": "Tag", "opposite:cheio": "water", "opposite:quente": "thermometer", "opposite:perto": "MapPinned", "opposite:cedo": "alarm", "opposite:fácil": "Puzzle", "opposite:grande": "Maximize2", "opposite:entrada": "DoorOpen", "opposite:puxar": "MoveHorizontal",
  "halves:casa": "bath", "halves:código": "mailbox", "halves:ar": "ac", "halves:escova": "toothbrush", "halves:data": "birthday", "halves:pastel": "tart", "halves:máquina": "washer", "halves:número": "phone", "halves:passe": "ticket", "halves:protetor": "sun",
  "halves:apanho": "bus", "halves:faço": "bag", "halves:passeio": "dog", "halves:vejo": "television", "halves:tomo": "shower", "halves:atendo": "PhoneCall", "halves:assino": "Signature", "halves:envio": "Send", "halves:atravesso": "crossing", "halves:preencho": "FilePenLine",
  "friend:puxar": "Magnet", "friend:pasta": "Folder", "friend:constipado": "nose", "friend:livraria": "Store", "friend:biblioteca": "Library", "friend:esquisito": "CircleQuestionMark", "friend:atualmente": "Newspaper", "friend:pretender": "Target", "friend:parentes": "people", "friend:educado": "handshake",
  "loom:na": "Folder", "loom:mas": "Split", "loom:ainda": "Hourglass", "loom:se": "GitFork", "loom:com": "UserPlus", "loom:de": "MapPin", "loom:a": "train", "loom:por": "elevator", "loom:e": "people", "loom:ou": "CalendarRange", "loom:porque": "CloudRain", "loom:que": "ThumbsUp", "loom:tambem": "Hand", "loom:ja": "Check", "loom:num": "Store", "loom:sem": "CandyOff", "loom:para": "Gift", "loom:quando": "PlaneLanding", "loom:me": "HandHelping", "loom:estar": "Speech",
  "loom:informação": "Info", "loom:normalmente": "roundTrip", "loom:realidade": "eye", "loom:possível": "Sparkles", "loom:curioso": "Search", "loom:artista": "Palette", "loom:realismo": "Frame", "loom:criar": "Hammer",
  "illus:cafe": "art_coffee", "illus:casa": "art_house", "illus:manha": "art_morning", "illus:pao": "art_bread", "illus:sol": "art_sun", "illus:mar": "art_sea", "illus:livro": "art_book", "illus:chave": "art_key", "illus:eletrico": "art_tram", "illus:jardim": "art_garden",
};
