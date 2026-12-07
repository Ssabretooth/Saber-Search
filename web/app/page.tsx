import Link from "next/link";
import { FileText, Scale, ShieldAlert, ArrowRight, Flag, Database, Search } from "lucide-react";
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
    <div className="bg-white min-h-screen">

      {/* ═══════════════════════════════════════════════════════════════════
          HERO — white ground, editorial stacked headline, right stat block
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-4 md:px-10 pt-8 pb-7 md:pt-14 md:pb-12">
        <div className="max-w-5xl mx-auto grid md:grid-cols-[1fr_auto] gap-8 md:gap-10 items-end">

          {/* left: headline */}
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-4 md:mb-6">
              Parliament Register&nbsp;×&nbsp;National Treasury eTenders
            </p>
            <h1 className="font-serif text-[2.1rem] sm:text-[3rem] md:text-[3.75rem] font-bold leading-[1.05] tracking-tight text-[#0d1117] mb-4 md:mb-6">
              Declared<br />
              Interests.<br />
              <span className="text-[#0047b9]">Followed.</span>
            </h1>
            <div className="w-8 h-[2px] bg-[#0047b9] mb-4 md:mb-6" />
            <p className="text-sm text-[#5b6478] max-w-sm md:max-w-md leading-relaxed mb-6 md:mb-8">
              Cross-referencing what MPs disclose against what government
              departments award. Every connection is a thread worth pulling.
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
      <section className="border-b border-[#e8edf4] px-4 md:px-10 py-8 md:py-14">
        <div className="max-w-5xl mx-auto">

          {/* label + headline — full-width on mobile, left col on desktop */}
          <div className="mb-6 md:grid md:grid-cols-[280px_1fr] md:gap-10 md:items-start">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-3">
                Data sources
              </p>
              <h2 className="font-serif text-2xl md:text-3xl font-bold leading-tight text-[#0d1117] mb-3">
                Three sources.<br />
                One picture.
              </h2>
              <div className="w-7 h-[2px] bg-[#0047b9]" />
            </div>
          </div>

          {/* source cards — single col on mobile, 3-col on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#e8edf4] border border-[#e8edf4]">
            {[
              {
                href: "/disclosures",
                Icon: FileText,
                label: "Financial Interests",
                figure: "5,905",
                desc: "MPs declare shareholdings, directorships, gifts and travel annually.",
              },
              {
                href: "/tenders",
                Icon: Scale,
                label: "Tender Awards",
                figure: "6,964",
                desc: "Government contracts from the National Treasury eTenders portal.",
              },
              {
                href: "/flags",
                Icon: ShieldAlert,
                label: "Declared Connections",
                figure: totalFlagged > 0 ? String(totalFlagged) : "—",
                desc: "Where a declared interest matches a company that won a contract.",
              },
            ].map(({ href, Icon, label, figure, desc }) => (
              <Link
                key={href}
                href={href}
                className="bg-white flex sm:flex-col items-start gap-4 sm:gap-0 px-4 py-4 sm:px-5 sm:py-6 hover:bg-[#f6f8fc] active:bg-[#e7f0fc] transition-colors group"
              >
                <Icon size={18} className="text-[#0047b9] shrink-0 stroke-[1.5] mt-0.5 sm:mb-4 sm:mt-0" />
                <div className="sm:w-full">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-[#8891a6] mb-1 sm:mb-2">{label}</p>
                  <p className="text-2xl sm:text-3xl font-bold tabular-nums text-[#0d1117] leading-none mb-1 sm:mb-3">{figure}</p>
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
      <section className="border-b border-[#e8edf4] px-4 md:px-10 py-8 md:py-14 bg-[#f9fafb]">
        <div className="max-w-5xl mx-auto">

          <div className="mb-6 md:grid md:grid-cols-[280px_1fr] md:gap-10 md:items-start">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-3">
                How it works
              </p>
              <h2 className="font-serif text-2xl md:text-3xl font-bold leading-tight text-[#0d1117] mb-3">
                In four steps.<br />
                To a flag.
              </h2>
              <div className="w-7 h-[2px] bg-[#0047b9]" />
            </div>
          </div>

          {/* steps — 2×2 on mobile, 4-col on sm+ */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 sm:gap-6">
            {[
              { n: "01", Icon: FileText, title: "MPs disclose",     body: "Annual declared interests filed to Parliament." },
              { n: "02", Icon: Database, title: "Contracts awarded", body: "Treasury publishes tender awards to eTenders." },
              { n: "03", Icon: Search,   title: "Names matched",    body: "Algorithm cross-references companies against register." },
              { n: "04", Icon: Flag,     title: "Flag raised",      body: "A match becomes a flag — a thread, not a verdict." },
            ].map(({ n, Icon, title, body }) => (
              <div key={n} className="bg-white sm:bg-transparent p-4 sm:p-0 border border-[#e8edf4] sm:border-0">
                <p className="font-serif text-3xl sm:text-5xl font-bold text-[#e8edf4] leading-none mb-2 sm:mb-3 select-none">{n}</p>
                <Icon size={15} className="text-[#0047b9] mb-2 sm:mb-3 stroke-[1.5]" />
                <p className="text-xs font-bold text-[#0d1117] mb-1">{title}</p>
                <p className="text-[11px] text-[#5b6478] leading-snug">{body}</p>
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
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-2">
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

          <div className="grid md:grid-cols-[280px_1fr] gap-6 md:gap-10 items-start">
            {/* left — desktop only sticky callout */}
            <div className="hidden md:block md:sticky md:top-6">
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-4">
                Latest connections
              </p>
              <h2 className="font-serif text-3xl font-bold leading-tight text-[#0d1117] mb-3">
                {feat ? (
                  <>
                    {cleanName(feat.inputs?.mp_name) || "Top flag"}<br />
                    <span className="text-[#0047b9]">{fmtAmount(feat.inputs?.tender_amount_zar)}</span>
                  </>
                ) : (
                  <>Declared.<br />Cross-referenced.</>
                )}
              </h2>
              <div className="w-7 h-[2px] bg-[#0047b9] mb-4" />
              {feat?.inputs?.tender_company && (
                <>
                  <p className="text-xs text-[#5b6478] leading-snug mb-1">declared interest in</p>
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
              Search the records.<br />
              Pull a thread.
            </h2>
            <p className="text-white/60 text-xs md:text-sm leading-relaxed">
              Every flag links back to the original parliamentary disclosure and
              the official tender award. All data is sourced from public records.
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
