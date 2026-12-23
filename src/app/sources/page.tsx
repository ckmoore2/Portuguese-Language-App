import type { Metadata } from "next";
import { FACTS_CHECKED_ON } from "@/lib/content/facts";
import { MISSIONS } from "@/lib/content/missions";
import { dictionaryLinks, REFERENCES } from "@/lib/content/sources";

export const metadata: Metadata = { title: "Sources" };

export default function SourcesPage() {
  const items = Object.values(MISSIONS).flatMap((mission) => mission.items);
  const checked = items.filter((item) => item.checkedAt);
  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h1>Sources</h1>
        <p className="max-w-prose">Mercury 3 Nine teaches the Portuguese of Portugal. These are the references to trust when the app, or anyone else, leaves you unsure.</p>
        <ul className="divide-y border-y">
          {REFERENCES.map((r) => <li key={r.name} className="py-3"><a className="text-lg font-semibold underline" href={r.url} target="_blank" rel="noreferrer">{r.name}</a> <span className="text-muted-foreground">({r.by})</span><p>{r.use}</p></li>)}
        </ul>
      </section>
      <section className="space-y-4">
        <h2>Word list</h2>
        <p className="max-w-prose">{checked.length} of {items.length} entries were confirmed in a published source on {FACTS_CHECKED_ON}. For some phrases, the source confirms the main word and not the whole phrase. No native speaker from Portugal has reviewed the list, the lessons or the stories yet. Every entry links to both dictionaries.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <thead><tr className="border-b-2 border-foreground"><th className="py-2 pr-4">Portuguese</th><th className="py-2 pr-4">English</th><th className="py-2 pr-4">Look up</th><th className="py-2">Status</th></tr></thead>
            <tbody>
              {items.map((item) => {
                const links = dictionaryLinks(item.headword);
                return (
                  <tr key={item.id} className="border-b align-top">
                    <td lang="pt-PT" className="py-2 pr-4 font-semibold">{item.phrase}</td>
                    <td className="py-2 pr-4">{item.en}</td>
                    <td className="py-2 pr-4"><a className="underline" href={links.infopedia} target="_blank" rel="noreferrer">Infopédia</a>, <a className="underline" href={links.priberam} target="_blank" rel="noreferrer">Priberam</a></td>
                    <td className="py-2">{item.checkedAt ? <a className="underline" href={item.checkedAt} target="_blank" rel="noreferrer">Confirmed</a> : "Needs review"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
