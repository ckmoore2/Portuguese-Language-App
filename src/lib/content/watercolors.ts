import type { PictureName } from "./pictures";

/** Each square sheet has nine equal cells, listed left to right by row. */
export const sheets: Record<string, readonly PictureName[]> = {
  portugal: ["art_coffee", "art_house", "art_morning", "art_bread", "art_sun", "art_sea", "art_book", "art_key", "art_tram"],
  home: ["table", "chair", "bed", "window", "DoorClosed", "BrickWall", "floor", "mirror", "drawer"],
};

export function watercolorCell(name: PictureName) {
  for (const [sheet, names] of Object.entries(sheets)) {
    const cell = names.indexOf(name);
    if (cell >= 0) return { src: "/images/tiles/" + sheet + ".png", cell };
  }
}
