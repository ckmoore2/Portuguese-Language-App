import type { PictureName } from "./pictures";

/** Each square sheet has nine equal cells, listed left to right by row. */
export const sheets: Record<string, readonly PictureName[]> = {
  portugal: ["art_coffee", "art_house", "art_morning", "art_bread", "art_sun", "art_sea", "art_book", "art_key", "art_tram"],
  home: ["table", "chair", "bed", "window", "DoorClosed", "BrickWall", "floor", "mirror", "drawer"],
  market: ["concept:BerryArt", "concept:BananaArt", "concept:GrapesArt", "concept:CarrotArt", "concept:TomatoArt", "concept:PineappleArt", "concept:HenArt", "concept:RabbitArt", "concept:DuckArt"],
  tools: ["concept:HammerArt", "concept:ScissorsArt", "concept:BrushArt", "concept:BucketArt", "concept:BroomArt", "concept:IronArt", "concept:FanArt", "concept:SewingArt", "concept:LadderArt"],
  navigation: ["concept:CompassArt", "concept:BinocularsArt", "concept:LighthouseArt", "concept:AnchorArt", "concept:SailArt", "concept:RingArt", "concept:CampArt", "concept:CanoeArt", "concept:TopoArt"],
  everyday: ["concept:HoneyArt", "concept:ApronArt", "concept:KettleArt", "concept:PanArt", "concept:BowlArt", "concept:LightsArt", "concept:BottleArt", "concept:LoafArt", "concept:BeachArt"],
};

export function watercolorCell(name: PictureName) {
  for (const [sheet, names] of Object.entries(sheets)) {
    const cell = names.indexOf(name);
    if (cell >= 0) return { src: "/images/tiles/" + sheet + ".png", cell };
  }
}
