import Link from "next/link";
import { FileText, Scale, ShieldAlert, ArrowRight } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { HomeFeed } from "./HomeFeed";

export const dynamic = "force-dynamic";

// ── types ─────────────────────────────────────────────────────────────────────

export type FeedFlag = {
  id: string;
  public_text: string | null;
  inputs: {
    mp_name?: string | null;
    mp_party?: string | null;
    tender_company?: string | null;
    tender_amount_zar?: string | null;
    award_date?: string | null;
    department?: string | null;
    disclosure_category?: string | null;
    disclosure_counterparty?: string | null;
    match_reason?: string | null;
  } | null;
};

// ── page ──────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const supabase = getSupabase();

  const { data: rawFlags, error } = await supabase
    .from("v_flags_public")
    .select("id, public_text, inputs")
    .eq("flag_type", "procurement_relationship")
    .order("inputs->tender_amount_zar", { ascending: false })
    .limit(50) as unknown as { data: FeedFlag[] | null; error: unknown };

  if (error) {
    console.error("Homepage flags fetch failed:", error);
  }

  // Deduplicate: highest-value row per (MP × company)
  const seen = new Set<string>();
  const topFlags: FeedFlag[] = [];
  for (const f of rawFlags ?? []) {
    const key = `${f.inputs?.mp_name ?? ""}|${f.inputs?.tender_company ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    topFlags.push(f);
    if (topFlags.length === 10) break;
  }

  const totalFlagged = rawFlags?.length ?? 0;

  return (
    <div className="max-w-4xl mx-auto">

      {/* ── MASTHEAD ── */}
      <div className="bg-[#1A3832] text-[#F5F3EC] px-7 py-10 mb-8 -mx-4 sm:-mx-8">
        <div className="max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#5A8070] mb-5">
            South African Parliamentary Accountability
          </p>
          <h1
            className="font-serif text-4xl md:text-5xl font-bold tracking-tight leading-[1.1] text-[#F5F3EC] mb-5"
          >
            Parliament declares it.<br />
            <span className="italic text-[#A8C5BC]">We make it findable.</span>
          </h1>
          <p className="text-sm text-[#8AADA4] leading-relaxed max-w-lg">
            South Africa&rsquo;s MPs are required by law to register every financial
            interest — directorships, shareholdings, consulting arrangements, and gifts.
            We cross-reference those declarations against government tender awards and
            surface connections worth examining.
          </p>
          <p className="text-[11px] text-[#4A7060] mt-4">
            All data sourced from the Parliament Register of Members&rsquo; Interests
            and the National Treasury eTenders portal.
          </p>
        </div>
      </div>

      {/* ── WORTH A LOOK (section entry strip) ── */}
      <div className="mb-8 -mx-4 sm:-mx-8 px-4 sm:px-8">
        <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#9A9490] mb-3">
          Start here
        </p>
        <div className="border border-[#D6D2C4] bg-white overflow-x-auto">
          <div className="flex divide-x divide-[#D6D2C4] min-w-[600px]">
            {[
              {
                href: "/disclosures",
                icon: FileText,
                label: "Financial Interests",
                figure: "5,905",
                desc: "MP declarations from the Register of Members' Interests.",
              },
              {
                href: "/tenders",
                icon: Scale,
                label: "Tender Awards",
                figure: "6,964",
                desc: "Government contracts cross-referenced against MP declarations.",
              },
              {
                href: "/flags",
                icon: ShieldAlert,
                label: "Declared Connections",
                figure: totalFlagged > 0 ? totalFlagged.toString() : "—",
                desc: "Records where a declared interest matches a tender award.",
              },
            ].map(({ href, icon: Icon, label, figure, desc }) => (
              <Link
                key={href}
                href={href}
                className="flex-1 px-5 py-4 hover:bg-[#F9F7F3] transition-colors group"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={11} className="text-[#1A3832] shrink-0" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#1A3832]">
                    {label}
                  </span>
                </div>
                <p className="text-2xl font-black tabular-nums text-[#1C1917] leading-none mb-1">
                  {figure}
                </p>
                <p className="text-[11px] text-[#6B6660] leading-snug">{desc}</p>
                <div className="flex items-center gap-1 mt-3 text-[10px] font-semibold text-[#1A3832] opacity-0 group-hover:opacity-100 transition-opacity">
                  Browse <ArrowRight size={9} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── MAIN FEED ── */}
      <HomeFeed flags={topFlags} totalFlagged={totalFlagged} fetchError={!!error} />

      {/* ── FOOTER ── */}
      <footer className="mt-12 border-t border-[#D6D2C4] pt-5 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#1C1917] tracking-wide">PUBLIKEYE</p>
            <p className="text-[11px] text-[#9A9490] mt-0.5">
              Official public records. We make them searchable.
            </p>
          </div>
          <nav className="flex gap-5">
            <Link href="/terms"  className="text-xs text-[#9A9490] hover:text-[#1C1917] transition-colors">Terms</Link>
            <Link href="/about"  className="text-xs text-[#9A9490] hover:text-[#1C1917] transition-colors">About</Link>
            <Link href="/flags"  className="text-xs text-[#9A9490] hover:text-[#1C1917] transition-colors">All flags</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
