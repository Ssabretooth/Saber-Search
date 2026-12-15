import Link from "next/link";
import { FileText, Scale, ShieldAlert, ArrowRight } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { HomeFeed } from "./HomeFeed";
import { cleanName, fmtAmount } from "@/lib/fmt";
import type { FeedFlag } from "@/lib/types/flags";

export const dynamic = "force-dynamic";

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

  return (
    <div className="bg-white min-h-screen overflow-x-hidden">

      {/* ═══════════════════════════════════════════════════════════════════
          HERO — white ground, editorial stacked headline, right stat block
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-4 md:px-10 pt-8 pb-7 md:pt-14 md:pb-12">
        <div className="max-w-5xl mx-auto grid md:grid-cols-[1fr_auto] gap-8 md:gap-10 items-end">

          {/* left: headline */}
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#8891a6] mb-4 md:mb-6">
              Parliament Register&nbsp;×&nbsp;National Treasury eTenders
            </p>
            <h1 className="font-serif text-[2.1rem] sm:text-[3rem] md:text-[3.75rem] font-bold leading-[1.05] tracking-tight text-[#0d1117] mb-4 md:mb-6">
              Declared<br />
              Interests.<br />
              <span className="text-[#0047b9]">Followed.</span>
            </h1>
            <div className="w-8 h-[2px] bg-[#0047b9] mb-4 md:mb-6" />
            <p className="text-sm text-[#5b6478] max-w-sm md:max-w-md leading-relaxed mb-6 md:mb-8">
              Algorithmic cross-reference of annual parliamentary disclosures
              against National Treasury procurement data. Each flag links directly
              to the source disclosure and contract award.
            </p>
            <div className="flex items-center gap-3">
              <Link
                href="/flags"
                className="inline-flex items-center gap-2 bg-[#0047b9] text-white text-xs font-semibold px-4 py-2.5 md:px-5 hover:bg-[#003494] transition-colors"
              >
                View all flags <ArrowRight size={12} />
              </Link>
              <Link
                href="/disclosures"
                className="text-xs font-medium text-[#5b6478] hover:text-[#1c2333] transition-colors"
              >
                Browse disclosures
              </Link>
            </div>
          </div>

          {/* right: live stats — desktop only */}
          <div className="hidden md:block border border-[#e8edf4] min-w-[190px]">
            {[
              { figure: "5,905",                                label: "MP interests on record" },
              { figure: "6,964",                                label: "Tender awards indexed" },
              { figure: totalFlagged > 0 ? String(totalFlagged) : "—", label: "Declared connections" },
              { figure: totalValueFmt + "+",                    label: "Total flagged value" },
            ].map(({ figure, label }, i) => (
              <div key={label} className={`px-5 py-3.5 ${i < 3 ? "border-b border-[#e8edf4]" : ""}`}>
                <p className="text-xl font-bold tabular-nums text-[#0d1117] leading-none">{figure}</p>
                <p className="text-[10px] text-[#8891a6] mt-1 tracking-wide">{label}</p>
              </div>
            ))}
          </div>

        </div>

        {/* mobile stat strip */}
        <div className="md:hidden mt-6 grid grid-cols-2 gap-px bg-[#e8edf4] border border-[#e8edf4]">
          {[
            { figure: "5,905",                                label: "MP interests" },
            { figure: "6,964",                                label: "Tender awards" },
            { figure: totalFlagged > 0 ? String(totalFlagged) : "—", label: "Connections" },
            { figure: totalValueFmt + "+",                    label: "Flagged value" },
          ].map(({ figure, label }) => (
            <div key={label} className="bg-white px-4 py-3">
              <p className="text-lg font-bold tabular-nums text-[#0d1117] leading-none">{figure}</p>
              <p className="text-[10px] text-[#8891a6] mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1 — DATASETS
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-4 md:px-10 py-8 md:py-12">
        <div className="max-w-5xl mx-auto">

          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#8891a6] mb-5">
            Three datasets
          </p>

          {/* source cards — single col on mobile, 3-col on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#e8edf4] border border-[#e8edf4]">
            {[
              {
                href: "/disclosures",
                Icon: FileText,
                label: "Financial Interests",
                figure: "5,905",
                desc: "Shareholdings, directorships, gifts and travel declared annually to Parliament.",
              },
              {
                href: "/tenders",
                Icon: Scale,
                label: "Tender Awards",
                figure: "6,964",
                desc: "OCDS-formatted contract awards from National Treasury eTenders, 2023 to 2026.",
              },
              {
                href: "/flags",
                Icon: ShieldAlert,
                label: "Cross-reference Flags",
                figure: totalFlagged > 0 ? String(totalFlagged) : "0",
                desc: "Declared interest names matched against contract award recipients.",
              },
            ].map(({ href, Icon, label, figure, desc }) => (
              <Link
                key={href}
                href={href}
                className="bg-white flex sm:flex-col items-start gap-4 sm:gap-0 px-4 py-4 sm:px-5 sm:py-6 hover:bg-[#f6f8fc] active:bg-[#e7f0fc] transition-colors group"
              >
                <Icon size={16} className="text-[#0047b9] shrink-0 stroke-[1.5] mt-0.5 sm:mb-4 sm:mt-0" />
                <div className="sm:w-full">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#8891a6] mb-1 sm:mb-2">{label}</p>
                  <p className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0d1117] leading-none mb-1 sm:mb-3">{figure}</p>
                  <p className="text-[11px] text-[#5b6478] leading-snug mb-2 sm:mb-4">{desc}</p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0047b9]">
                    Explore <ArrowRight size={9} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2 — HOW IT WORKS
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-4 md:px-10 py-8 md:py-12 bg-[#f9fafb]">
        <div className="max-w-5xl mx-auto">

          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#8891a6] mb-6">
            Four-stage pipeline
          </p>

          {/* Desktop pipeline — connected steps with arrows */}
          <div className="hidden sm:flex items-start gap-3">
            {([
              { n: "01", title: "Declarations ingested",  body: "Parliament's register of members' interests, parsed from annual PDF filings." },
              { n: "02", title: "Awards indexed",         body: "OCDS contract awards from National Treasury eTenders API, 6,964 records." },
              { n: "03", title: "Cross-referenced",       body: "Three-tier match: normalised exact, similarity >= 0.88, token overlap." },
              { n: "04", title: "Signal emitted",         body: "Match generates a flag linked to both source records. Not an allegation." },
            ] as const).map(({ n, title, body }, i, arr) => (
              <div key={n} className="flex items-start gap-3 flex-1">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#0047b9] shrink-0" />
                    <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-[#8891a6]">{n}</span>
                  </div>
                  <p className="text-[11px] font-bold text-[#0d1117] mb-1.5 leading-tight">{title}</p>
                  <p className="text-[11px] text-[#5b6478] leading-snug">{body}</p>
                </div>
                {i < arr.length - 1 && (
                  <ArrowRight size={12} className="text-[#dde3ee] mt-[6px] shrink-0" />
                )}
              </div>
            ))}
          </div>

          {/* Mobile pipeline — vertical with connecting line */}
          <div className="sm:hidden space-y-0">
            {([
              { n: "01", title: "Declarations ingested",  body: "Parliament's register of members' interests, parsed from annual PDF filings." },
              { n: "02", title: "Awards indexed",         body: "OCDS contract awards from National Treasury eTenders API, 6,964 records." },
              { n: "03", title: "Cross-referenced",       body: "Three-tier match: normalised exact, similarity >= 0.88, token overlap." },
              { n: "04", title: "Signal emitted",         body: "Match generates a flag linked to both source records. Not an allegation." },
            ] as const).map(({ n, title, body }, i, arr) => (
              <div key={n} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="w-2 h-2 rounded-full bg-[#0047b9] shrink-0 mt-[14px]" />
                  {i < arr.length - 1 && (
                    <div className="w-px flex-1 bg-[#e8edf4] mt-1 min-h-[24px]" />
                  )}
                </div>
                <div className="pb-5">
                  <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-[#8891a6] block mb-1">{n}</span>
                  <p className="text-xs font-bold text-[#0d1117] mb-1 leading-tight">{title}</p>
                  <p className="text-[11px] text-[#5b6478] leading-snug">{body}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3 — LATEST CONNECTIONS (feed)
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-4 md:px-10 py-8 md:py-14">
        <div className="max-w-5xl mx-auto">

          {/* header — full width on mobile */}
          <div className="flex items-start justify-between mb-5 md:hidden">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#8891a6] mb-2">
                Latest connections
              </p>
              <h2 className="font-serif text-xl font-bold leading-tight text-[#0d1117]">
                {feat ? cleanName(feat.inputs?.mp_name) || "Top flag" : "Declared. Cross-referenced."}
              </h2>
            </div>
            <Link
              href="/flags"
              className="shrink-0 mt-1 text-[10px] font-semibold text-[#0047b9] flex items-center gap-1"
            >
              All records <ArrowRight size={9} />
            </Link>
          </div>

          <div className="grid md:grid-cols-[280px_1fr] gap-6 md:gap-10 items-start overflow-hidden">
            {/* left — desktop only sticky callout */}
            <div className="hidden md:block md:sticky md:top-6">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#8891a6] mb-4">
                Latest connections
              </p>
              <h2 className="font-serif text-3xl font-bold leading-tight text-[#0d1117] mb-3">
                {feat ? (
                  <>
                    {cleanName(feat.inputs?.mp_name) || "Top flag"}<br />
                    <span className="font-mono text-[#0047b9]">{fmtAmount(feat.inputs?.tender_amount_zar)}</span>
                  </>
                ) : (
                  <>Declared.<br />Cross-referenced.</>
                )}
              </h2>
              {feat?.inputs?.tender_company && (
                <>
                  <p className="text-xs text-[#8891a6] leading-snug mb-1">declared interest in</p>
                  <p className="text-sm font-semibold text-[#0d1117] leading-snug mb-4">
                    {feat.inputs.tender_company}
                  </p>
                </>
              )}
              <Link
                href="/flags"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0047b9] hover:gap-2 transition-all"
              >
                All {totalFlagged > 0 ? totalFlagged : ""} records <ArrowRight size={10} />
              </Link>
            </div>

            {/* feed */}
            <div>
              <HomeFeed flags={topFlags} totalFlagged={totalFlagged} fetchError={!!error} />
            </div>
          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          CTA BAND — blue
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="bg-[#0047b9] px-4 md:px-10 py-8 md:py-12">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-6 md:gap-8 items-center">
          <div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-white leading-tight mb-2">
              Open the data.
            </h2>
            <p className="text-white/60 text-xs md:text-sm leading-relaxed">
              Every flag links to the source parliamentary disclosure and the
              contract award. Official public records, cross-referenced and searchable.
            </p>
          </div>
          <div className="flex flex-col xs:flex-row gap-2.5 md:justify-end">
            <Link
              href="/flags"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#0047b9] text-xs font-bold px-5 py-2.5 hover:bg-[#f0f4fb] transition-colors"
            >
              Browse all flags <ArrowRight size={12} />
            </Link>
            <Link
              href="/disclosures"
              className="inline-flex items-center justify-center gap-2 border border-white/30 text-white text-xs font-semibold px-5 py-2.5 hover:bg-white/10 transition-colors"
            >
              Search disclosures
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-[#e8edf4] px-4 md:px-10 py-5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#1c2333] tracking-wide">PUBLIKEYE</p>
            <p className="text-[11px] text-[#8891a6] mt-0.5">
              Official public records. Cross-referenced and searchable.
            </p>
          </div>
          <nav className="flex gap-5">
            <Link href="/terms" className="text-xs text-[#8891a6] hover:text-[#1c2333] transition-colors">Terms</Link>
            <Link href="/about" className="text-xs text-[#8891a6] hover:text-[#1c2333] transition-colors">About</Link>
            <Link href="/flags" className="text-xs text-[#8891a6] hover:text-[#1c2333] transition-colors">All flags</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
