"use client";

import { useSyncExternalStore } from "react";
import { DISPLAY_KEY, parseDisplay, TEXT_SIZES, type DisplaySettings, type TextSize } from "@/components/site/display";

const LABELS: Record<TextSize, string> = { normal: "Normal", large: "Large", larger: "Larger" };
const CHANGED = "m3n-display-changed";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(CHANGED, onChange); window.removeEventListener("storage", onChange); };
}
function read(): string | null {
  try { return localStorage.getItem(DISPLAY_KEY); } catch { return null; }
}

function save(settings: DisplaySettings) {
  const root = document.documentElement;
  if (settings.text === "normal") delete root.dataset.text; else root.dataset.text = settings.text;
  if (settings.lessMotion) root.dataset.motion = "less"; else delete root.dataset.motion;
  try { localStorage.setItem(DISPLAY_KEY, JSON.stringify(settings)); } catch { /* storage is blocked: the change lasts until reload */ }
  window.dispatchEvent(new Event(CHANGED));
}

export function DisplayForm() {
  const settings = parseDisplay(useSyncExternalStore(subscribe, read, () => null));
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 font-semibold">Text size</legend>
        <div className="flex flex-wrap gap-x-6">
          {TEXT_SIZES.map((size) => (
            <label key={size} className="flex min-h-11 items-center gap-2">
              <input type="radio" name="text-size" className="size-5 accent-kiosk" checked={settings.text === size} onChange={() => save({ ...settings, text: size })} />{LABELS[size]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 accent-kiosk" checked={settings.lessMotion} onChange={(e) => save({ ...settings, lessMotion: e.target.checked })} />Turn off animations
      </label>
      <p>Saved on this device only.</p>
    </div>
  );
}
