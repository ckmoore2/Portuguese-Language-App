import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { OwnerBlock } from "@/components/site/OwnerBlock";
import { APP_NAME } from "@/lib/brand";
import { CNPD_URL, LEGAL_UPDATED } from "@/lib/content/legal";

export const metadata: Metadata = { title: "Privacy" };

const STORED = [
  ["Your email and a scrambled form of your password", "To log you in", "Needed to provide the app you signed up for"],
  ["The date and version of the terms you accepted", "To show what was agreed", "Our legitimate interest in keeping a record"],
  ["Region, level, timeline, goals, an optional name and an optional built-in avatar", "To choose lessons and missions, and to show your name and picture on your profile", "Needed to provide the app"],
  ["Mission results, words due for review, words you looked up, and mistakes with short quotes from tutor chats", "To plan practice and show progress", "Needed to provide the app"],
  ["Which lessons, stories and writing tasks you finished, your latest attempt time, number of tries and best score. We do not store the writing exercise text", "To choose your next lesson", "Needed to provide the app"],
  ["Short notes from tutor conversations", "So the tutor remembers your goals", "Our legitimate interest in useful lessons. You can turn this off in settings"],
  ["Which days you practiced, points, coins, coin goals, badges and your time zone", "To run streaks, badges and daily goals", "Needed to provide the app"],
  ["If you join the games: a player name you pick from a list, matches, scores, rating, league, pod, pod story lines and whether you checked in by voice", "To run matches, leaderboards and study pods", "Needed to provide a feature you chose to join"],
];
const COMPANIES = [
  ["Supabase", "Accounts and the database", "Everything in the table above"],
  ["Anthropic, OpenAI or Google, whichever one is switched on", "The tutor, the translator, writing feedback and checking pod story lines", "Your messages, the text you translate, writing you ask it to check, your pod's story lines, and for the tutor your region, level, timeline, current lessons, trouble spots and notes"],
  ["Microsoft Azure", "Reading Portuguese aloud and scoring speech", "The text to read, and your recording while it's being scored"],
  ["OpenAI", "Backup speech recognition, and finding related notes", "Your recording, or the text of your notes and latest message"],
];

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={head[0]}>
      <table className="w-full min-w-[36rem] text-left">
        <thead><tr className="border-b-2 border-foreground">{head.map((cell) => <th key={cell} scope="col" className="py-2 pr-4">{cell}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row[0]} className="border-b align-top">{row.map((cell) => <td key={cell} className="py-2 pr-4">{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default async function PrivacyPage() {
  await connection(); // the owner's details come from the server's settings, not the build
  return (
    <article className="space-y-10 [&_p]:max-w-prose [&_section]:space-y-4 [&_ul]:max-w-prose [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
      <header className="space-y-3">
        <h1>Privacy</h1>
        <p>Updated {LEGAL_UPDATED}. {APP_NAME} has no ads and no tracking, and we don&apos;t sell your data.</p>
      </header>
      <section><h2>Who is responsible</h2><OwnerBlock /></section>
      <section>
        <h2>What we store and why</h2>
        <Table head={["What", "What it's for", "Legal reason"]} rows={STORED} />
        <p>The starting-point quiz runs in your browser. We do not save the answers or change your profile level. If you email a story report, the draft includes the line identifier. Sending it shares your email address and message with the operator.</p>
        <p>We don&apos;t save voice recordings or the text you translate. When you say a message three times against the clock, the recordings stay in your browser and go when you leave the page. We don&apos;t ask about race, health, immigration status or money, and the tutor is told not to note them. Please leave them out of your messages.</p>
      </section>
      <section>
        <h2>What other players see</h2>
        <p>Nothing, unless you join the games. Then people you play against see your player name, score, rating changes and any ready-made phrase you send. Leaderboards show your player name and results unless you turn that off. Your pod sees your points for the day, whether you checked in, and your story lines.</p>
        <p>They never see your real name, email, region, notes or recordings. You can leave the games at any time, and that deletes your player data. Matches you shared with others keep your score and rating with no name or account attached, so their results still stand. The same happens if you delete your account. Matches are picked by game, settings and rating, nothing else.</p>
      </section>
      <section>
        <h2>Who else handles your data</h2>
        <Table head={["Company", "What for", "What it receives"]} rows={COMPANIES} />
        <p>A company only receives data when its feature is switched on and you use it. These companies may handle data in the United States or other countries outside the EU. Contact us to ask which safeguards cover a transfer.</p>
      </section>
      <section>
        <h2>How long we keep it</h2>
        <p>Until you delete it. You can remove single notes, erase your learning data, or delete your whole account. The companies above may keep copies or logs for a limited time under their own terms.</p>
      </section>
      <section>
        <h2>Your rights</h2>
        <ul>
          <li><strong>See or move your data:</strong> download it in <Link className="underline" href="/settings">settings</Link>.</li>
          <li><strong>Correct it:</strong> change your <Link className="underline" href="/profile">profile</Link> or plan at any time.</li>
          <li><strong>Delete it:</strong> remove <Link className="underline" href="/notes">notes</Link>, or delete your account in settings.</li>
          <li><strong>Object or ask us to pause:</strong> turn off tutor notes in settings, or contact us about anything else.</li>
        </ul>
        <p>We answer requests within one month. You can also complain to a data protection authority. In Portugal that&apos;s the <a className="underline" href={CNPD_URL} target="_blank" rel="noreferrer">CNPD</a>.</p>
        <p>You need to give an email and password to have an account. Your name and extra notes are optional. The app adjusts lessons to your results automatically, but makes no decisions with legal or similarly serious effects.</p>
      </section>
      <section>
        <h2>Cookies and device storage</h2>
        <ul>
          <li><strong>Login cookies</strong> keep you logged in until you close the browser. Tick &ldquo;Keep me logged in&rdquo; and they last 90 days.</li>
          <li><strong>Display settings</strong>, like text size, are saved on your device when you change them.</li>
        </ul>
        <p>That&apos;s all of them, which is why there&apos;s no cookie banner.</p>
      </section>
      <section>
        <h2>AI in this app</h2>
        <p>The tutor and translator are AI, and so are the voices when a speech service is switched on. They make mistakes. Don&apos;t rely on them for legal, medical or immigration decisions.</p>
      </section>
      <section><h2>Age</h2><p>Accounts are for people 18 and older. If you think a child has made one, contact us and we&apos;ll delete it.</p></section>
    </article>
  );
}
