/** Display settings live on the device, because a phone and a laptop may need different ones. */
export const TEXT_SIZES = ["normal", "large", "larger"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
export interface DisplaySettings {
  text: TextSize;
  lessMotion: boolean;
}

export const DISPLAY_KEY = "m3n-display";
export const DEFAULT_DISPLAY: DisplaySettings = { text: "normal", lessMotion: false };

export function parseDisplay(raw: string | null): DisplaySettings {
  try {
    const value = JSON.parse(raw ?? "null") as Partial<DisplaySettings> | null;
    return {
      text: TEXT_SIZES.find((size) => size === value?.text) ?? "normal",
      lessMotion: value?.lessMotion === true,
    };
  } catch {
    return DEFAULT_DISPLAY;
  }
}

/** Runs before the first paint, so the page doesn't jump. Fixed text: never put user input in here. */
export const DISPLAY_SCRIPT = `try{var d=JSON.parse(localStorage.getItem("${DISPLAY_KEY}")||"{}"),r=document.documentElement;if(d.text==="large"||d.text==="larger")r.dataset.text=d.text;if(d.lessMotion===true)r.dataset.motion="less"}catch(e){}`;
