import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ART_PICTURES, type ArtPicture } from "@/lib/content/pictures";
import { addEntry, type Entry } from "@/lib/game/personal-tiles";
import type { TilePair } from "@/lib/content/tiles";
import { seededRandom, shuffle } from "@/lib/game/engine";
import { TilePicture } from "./TilePicture";
import { DOMINO, PairLine } from "./parts";

export function Collection({ entries, save }: { entries: Entry[]; save: (items: Entry[]) => void }) {
  const [pt, setPt] = useState("");
  const [en, setEn] = useState("");
  const [art, setArt] = useState<ArtPicture>("art_morning");
  const [localImage, setImage] = useState<string>();
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState("");
  const field = "block w-full rounded-md border bg-card px-3 py-2";
  return <details className="rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-semibold text-kiosk">Add words or phrases · My collection ({entries.length})</summary>
    <p className="my-3">Enter both sides once for Memory, Word pairs and Translation dominoes. Saved in this browser. Illustrated examples fill small decks.</p>
    <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={event => {
      event.preventDefault();
      if (!pt.trim() || !en.trim()) return setMessage("Enter text on both sides.");
      try {
        if (reading) return;
        save(addEntry(entries, { pt, en, icon: art, localImage }));
        event.currentTarget.reset();
        setImage(undefined);
        setMessage("Added " + pt + " · " + en + " to all three games.");
        setPt(""); setEn(""); setArt("art_morning");
      } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save."); }
    }}>
      <label>Portuguese<input className={field} lang="pt-PT" placeholder="Bom dia" required maxLength={80} value={pt} onChange={event => setPt(event.target.value)} /></label>
      <label>English<input className={field} placeholder="Good morning" required maxLength={80} value={en} onChange={event => {
        setEn(event.target.value);
        const name = event.target.value.trim().toLowerCase().split(" ").findLast(word => Object.hasOwn(ART_PICTURES, "art_" + word));
        if (name) setArt(("art_" + name) as ArtPicture);
      }} /></label>
      <label>Illustration<select className={field} value={art} onChange={event => setArt(event.target.value as ArtPicture)}>
        {Object.keys(ART_PICTURES).map(key => <option key={key} value={key}>{key.slice(4)}</option>)}
      </select></label>
      <Button type="submit" disabled={reading}>Add to games</Button>
      <label className="col-span-full text-sm">Optional custom illustration · PNG, JPEG or WebP up to 250 KB
        <input type="file" disabled={reading} accept="image/png,image/jpeg,image/webp" className="block w-full py-2 file:mr-3 file:font-semibold" onChange={event => {
          const file = event.target.files?.[0];
          setImage(undefined);
          setMessage("");
          if (!file) return;
          if (file.size > 250000 || !["image/png","image/jpeg","image/webp"].includes(file.type)) {
            event.target.value = "";
            return setMessage("Choose a PNG, JPEG or WebP up to 250 KB.");
          }
          setReading(true);
          const reader = new FileReader();
          reader.onloadend = () => {
            setReading(false);
            if (typeof reader.result === "string") setImage(reader.result);
            else setMessage("The illustration could not be read.");
          };
          reader.readAsDataURL(file);
        }} />
      </label>
    </form>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <TilePicture localImage={localImage} name={art} size={72} />
      <Piece pair={{ left: pt.trim() || "Manhã", right: en.trim() || "Morning" }} />
      <p role="status">{message}</p>
    </div>
    {entries.map((entry,i) => <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2 wrap-anywhere" key={entry.pt}>
      <span>{entry.pt} · {entry.en}</span>
      <Button variant="outline" onClick={() => {
        try { save(entries.filter((_,j) => j !== i)); setMessage("Removed " + entry.pt); }
        catch { setMessage("Could not remove this entry."); }
      }}>Remove</Button>
    </div>)}
  </details>;
}

function Piece({ pair, hidden = false }: { pair: Pick<TilePair,"left"|"right">; hidden?: boolean }) {
  return <div className={DOMINO + " translation-piece w-72 max-w-full text-center font-medium"}>
    <span className="self-center p-2">{pair.right}</span>
    <span className="w-0.5 rounded-full bg-black" />
    <span className="self-center p-2" lang="pt-PT">{hidden ? "?" : pair.left}</span>
  </div>;
}

export function TranslationDominoes({ pairs, seed, again }: { pairs: readonly TilePair[]; seed: number; again: () => void }) {
  const [step,setStep] = useState(0);
  const [miss,setMiss] = useState("");
  const line = shuffle(pairs, seededRandom(seed));
  const current = line[step];
  const options = current && shuffle([current, ...shuffle(line.filter(p => p !== current), seededRandom(seed+step)).slice(0,3)], seededRandom(seed+step+7));
  return <section aria-label="Translation dominoes" className="space-y-5">
    <div className="flex flex-col items-center gap-4 rounded-xl bg-secondary p-5">
      <p role="status">{step} of {line.length} joined. {miss && "Try another translation."}</p>
      {current?.icon && <span data-picture={current.icon}><TilePicture name={current.icon} localImage={current.localImage} size={96} /></span>}
      {current ? <Piece pair={current} hidden /> : <Button onClick={again}>Play again</Button>}
      <div className="grid w-full max-w-xl grid-cols-2 gap-4">
        {options?.map(pair => <button key={pair.id} lang="pt-PT" className={DOMINO + " block! px-2 " + (miss === pair.id ? "ring-2 ring-brick" : "hover:ring-2 hover:ring-tile")}
          onClick={() => { if (pair === current) { setStep(step+1); setMiss(""); } else setMiss(pair.id); }}>{pair.left}</button>)}
      </div>
    </div>
    {step > 0 && <PairLine pair={line[step-1]} />}
    <div className="flex flex-wrap gap-4">{line.slice(0,step).reverse().map(pair => <Piece key={pair.id} pair={pair} />)}</div>
  </section>;
}
