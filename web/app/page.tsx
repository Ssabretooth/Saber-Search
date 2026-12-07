import Link from "next/link";
import { FileText, Scale, ShieldAlert, ArrowRight } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { HomeFeed } from "./HomeFeed";
import { cleanName, fmtAmount, fmtDate, partyAbbr, partyDotClass } from "@/lib/fmt";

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

  // Fetch without ordering — avoids JSONB text-sort bug, sort client-side.
  // Run the data fetch and count in parallel.
  const [flagsRes, countRes] = await Promise.all([
    supabase
      .from("v_flags_public")
      .select("id, public_text, inputs")
      .eq("flag_type", "procurement_relationship")
      .limit(200),
    supabase
      .from("v_flags_public")
      .select("id", { count: "exact", head: true })
      .eq("flag_type", "procurement_relationship"),
  ]);

  const rawFlags = flagsRes.data as FeedFlag[] | null;
  const error = flagsRes.error;
  const totalFlagged = countRes.count ?? 0;

  if (error) console.error("Homepage flags fetch failed:", error);

  // Sort numerically by tender value
  const sorted = [...(rawFlags ?? [])].sort((a, b) => {
    const av = parseFloat(a.inputs?.tender_amount_zar ?? "0") || 0;
    const bv = parseFloat(b.inputs?.tender_amount_zar ?? "0") || 0;
    return bv - av;
  });

  // Deduplicate: highest-value row per (MP × company), take top 10
  const seen = new Set<string>();
  const topFlags: FeedFlag[] = [];
  for (const f of sorted) {
    const key = `${f.inputs?.mp_name ?? ""}|${f.inputs?.tender_company ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    topFlags.push(f);
    if (topFlags.length === 10) break;
  }

  // Compute total declared value across fetched records (approximate)
  const totalValue = sorted.reduce((sum, f) => {
    return sum + (parseFloat(f.inputs?.tender_amount_zar ?? "0") || 0);
  }, 0);
  const totalValueFmt =
    totalValue >= 1e9
      ? `R${(totalValue / 1e9).toFixed(1)}B`
      : `R${(totalValue / 1e6).toFixed(0)}M`;

  // Featured record — top flag by value after deduplication
  const feat = topFlags[0] ?? null;
  const featName = feat ? cleanName(feat.inputs?.mp_name) : null;
  const featAbbr = feat ? partyAbbr(feat.inputs?.mp_party) : null;
  const featDot  = featAbbr ? partyDotClass(featAbbr) : null;

  return (
    <div className="max-w-4xl mx-auto">

      {/* ── MASTHEAD ── */}
      <div className="bg-[#1A3832] text-[#F5F3EC] px-7 py-10 mb-0 -mx-4 sm:-mx-8">
        {feat ? (
          <div className="max-w-2xl">

            {/* source label */}
            <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#4A7060] mb-6">
              Parliament Register of Members&rsquo; Interests &nbsp;×&nbsp; National Treasury eTenders
            </p>

            {/* editorial label */}
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#5A8070] mb-3">
              Top cross-reference by value
            </p>

            {/* MP name — the subject */}
            <div className="flex items-start gap-3 mb-1">
              {featDot && (
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 mt-2.5 ${featDot}`} aria-hidden />
              )}
              <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight text-[#F5F3EC]">
                {featName || "Unknown Member"}
              </h1>
            </div>

            <p className="text-sm text-[#7AA898] mb-1 pl-5">
              holds a declared interest in
            </p>

            {/* Company — warm amber, the revelation */}
            <p className="font-serif text-xl sm:text-2xl font-bold text-[#E8C07A] mb-6 pl-5 leading-snug">
              {feat.inputs?.tender_company ?? "—"}
            </p>

            {/* Amount block — the hook */}
            <div className="border-l-2 border-[#2D5848] pl-5 mb-6">
              <p className="text-[9px] font-bold uppercase tracking-widest text-[#5A8070] mb-1">
                Tender value
              </p>
              <p className="text-4xl sm:text-5xl font-black tabular-nums text-[#F5F3EC] leading-none">
                {fmtAmount(feat.inputs?.tender_amount_zar)}
              </p>
              {feat.inputs?.department && (
                <p className="text-sm text-[#8AADA4] mt-2 leading-snug">
                  Awarded by {feat.inputs.department}
                </p>
              )}
              {feat.inputs?.award_date && (
                <p className="text-xs text-[#5A8070] mt-0.5">
                  {fmtDate(feat.inputs.award_date)}
                </p>
              )}
            </div>

            {/* Stats strip */}
            <div className="flex items-center gap-6 mb-5">
              <div>
                <p className="text-xl font-black tabular-nums text-[#F5F3EC]">
                  {totalFlagged > 0 ? totalFlagged : "—"}
                </p>
                <p className="text-[9px] text-[#5A8070] uppercase tracking-widest">
                  cross-references
                </p>
              </div>
              <div className="w-px h-8 bg-[#2D5848]" />
              <div>
                <p className="text-xl font-black tabular-nums text-[#F5F3EC]">
                  {totalValueFmt}+
                </p>
                <p className="text-[9px] text-[#5A8070] uppercase tracking-widest">
                  declared value
                </p>
              </div>
            </div>

            {/* Legal notice */}
            <p className="text-[10px] text-[#4A7060] leading-relaxed max-w-sm border-l border-[#2A4A3C] pl-3">
              Declared connection — not an allegation of wrongdoing. A declared
              interest in a company that received a government contract may have
              a lawful explanation.
            </p>
          </div>
        ) : (
          /* Fallback when no flags published yet */
          <div className="max-w-2xl">
            <p className="text-[9px] font-bold uppercase tracking-[0.28em] text-[#4A7060] mb-6">
              Parliament Register of Members&rsquo; Interests &nbsp;×&nbsp; National Treasury eTenders
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-tight text-[#F5F3EC] mb-4">
              Public record.<br />
              <span className="italic text-[#A8C5BC]">No filter.</span>
            </h1>
            <p className="text-sm text-[#8AADA4] leading-relaxed max-w-lg">
              Cross-referencing declared MP interests against government tender awards.
              All data sourced from official public records.
            </p>
          </div>
        )}
      </div>

      {/* ── SECTION INDEX ── flush below masthead, no gap ── */}
      <div className="mb-8 -mx-4 sm:-mx-8 px-4 sm:px-8">
        <div className="border border-[#D6D2C4] border-t-0 bg-white overflow-x-auto">
          <div className="flex divide-x divide-[#D6D2C4] min-w-[600px]">
            {[
              {
                href: "/disclosures",
                icon: FileText,
                label: "Financial Interests",
                figure: "5,905",
                desc: "Declared MP interests on the Register of Members' Interests.",
              },
              {
                href: "/tenders",
                icon: Scale,
                label: "Tender Awards",
                figure: "6,964",
                desc: "Government contracts from the National Treasury eTenders portal.",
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
                className="flex-1 px-5 py-4 hover:bg-[#F9F7F3] transition-colors"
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
                <p className="text-[11px] text-[#6B6660] leading-snug mb-3">{desc}</p>
                <div className="flex items-center gap-1 text-[10px] font-semibold text-[#1A3832]">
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
              Official public records. Cross-referenced and searchable.
            </p>
          </div>
          <nav className="flex gap-5">
            <Link href="/terms" className="text-xs text-[#9A9490] hover:text-[#1C1917] transition-colors">Terms</Link>
            <Link href="/about" className="text-xs text-[#9A9490] hover:text-[#1C1917] transition-colors">About</Link>
            <Link href="/flags" className="text-xs text-[#9A9490] hover:text-[#1C1917] transition-colors">All flags</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
