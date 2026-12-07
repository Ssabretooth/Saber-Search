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
      <section className="border-b border-[#e8edf4] px-6 md:px-10 pt-14 pb-12">
        <div className="max-w-5xl mx-auto grid md:grid-cols-[1fr_auto] gap-10 items-end">

          {/* left: headline */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0047b9] mb-6">
              Parliament Register of Members&rsquo; Interests&nbsp;&nbsp;×&nbsp;&nbsp;National Treasury eTenders
            </p>
            <h1 className="font-serif text-[3.5rem] sm:text-[4.5rem] font-bold leading-[1.0] tracking-tight text-[#0d1117] mb-6">
              Declared<br />
              Interests.<br />
              <span className="text-[#0047b9]">Followed.</span>
            </h1>
            {/* accent bar */}
            <div className="w-10 h-[3px] bg-[#0047b9] mb-6" />
            <p className="text-[15px] text-[#5b6478] max-w-md leading-relaxed mb-8">
              Cross-referencing what MPs disclose against what government
              departments award. Every connection is a thread worth pulling.
            </p>
            <div className="flex items-center gap-3">
              <Link
                href="/flags"
                className="inline-flex items-center gap-2 bg-[#0047b9] text-white text-sm font-semibold px-5 py-2.5 hover:bg-[#003494] transition-colors"
              >
                View all flags <ArrowRight size={14} />
              </Link>
              <Link
                href="/disclosures"
                className="text-sm font-medium text-[#5b6478] hover:text-[#1c2333] transition-colors"
              >
                Browse disclosures
              </Link>
            </div>
          </div>

          {/* right: live stats */}
          <div className="hidden md:block border border-[#e8edf4] min-w-[200px]">
            {[
              { figure: "5,905",                                label: "MP interests on record" },
              { figure: "6,964",                                label: "Tender awards indexed" },
              { figure: totalFlagged > 0 ? String(totalFlagged) : "—", label: "Declared connections" },
              { figure: totalValueFmt + "+",                    label: "Total flagged value" },
            ].map(({ figure, label }, i) => (
              <div key={label} className={`px-6 py-4 ${i < 3 ? "border-b border-[#e8edf4]" : ""}`}>
                <p className="text-2xl font-bold tabular-nums text-[#0d1117] leading-none">{figure}</p>
                <p className="text-[11px] text-[#8891a6] mt-1 tracking-wide">{label}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1 — DATASETS
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-6 md:px-10 py-14">
        <div className="max-w-5xl mx-auto grid md:grid-cols-[280px_1fr] gap-10 items-start">

          {/* left label + headline */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-4">
              Data sources
            </p>
            <h2 className="font-serif text-3xl font-bold leading-tight text-[#0d1117] mb-3">
              Three sources.<br />
              One picture.
            </h2>
            <div className="w-8 h-[2px] bg-[#0047b9]" />
          </div>

          {/* right: source cards */}
          <div className="grid sm:grid-cols-3 gap-px bg-[#e8edf4] border border-[#e8edf4]">
            {[
              {
                href: "/disclosures",
                Icon: FileText,
                label: "Financial Interests",
                figure: "5,905",
                desc: "MPs must declare shareholdings, directorships, gifts and sponsored travel annually.",
              },
              {
                href: "/tenders",
                Icon: Scale,
                label: "Tender Awards",
                figure: "6,964",
                desc: "Government contracts published on the National Treasury eTenders portal.",
              },
              {
                href: "/flags",
                Icon: ShieldAlert,
                label: "Declared Connections",
                figure: totalFlagged > 0 ? String(totalFlagged) : "—",
                desc: "Records where a declared interest matches a company that won a contract.",
              },
            ].map(({ href, Icon, label, figure, desc }) => (
              <Link
                key={href}
                href={href}
                className="bg-white px-5 py-6 hover:bg-[#f6f8fc] transition-colors group"
              >
                <Icon size={20} className="text-[#0047b9] mb-4 stroke-[1.5]" />
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#8891a6] mb-2">{label}</p>
                <p className="text-3xl font-bold tabular-nums text-[#0d1117] leading-none mb-3">{figure}</p>
                <p className="text-[12px] text-[#5b6478] leading-snug mb-4">{desc}</p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0047b9] group-hover:gap-2 transition-all">
                  Explore <ArrowRight size={10} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2 — HOW IT WORKS
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-6 md:px-10 py-14 bg-[#f9fafb]">
        <div className="max-w-5xl mx-auto grid md:grid-cols-[280px_1fr] gap-10 items-start">

          {/* left */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-4">
              How it works
            </p>
            <h2 className="font-serif text-3xl font-bold leading-tight text-[#0d1117] mb-3">
              In four steps.<br />
              To a flag.
            </h2>
            <div className="w-8 h-[2px] bg-[#0047b9]" />
          </div>

          {/* right: numbered steps */}
          <div className="grid sm:grid-cols-4 gap-6">
            {[
              { n: "01", Icon: FileText,  title: "MPs disclose",    body: "Parliament members file annual interests — shareholders, directors, gifts." },
              { n: "02", Icon: Database,  title: "Contracts awarded", body: "Treasury publishes tender awards to the National eTenders portal." },
              { n: "03", Icon: Search,    title: "Names matched",    body: "An algorithm cross-references declared company names against contract winners." },
              { n: "04", Icon: Flag,      title: "Flag raised",      body: "A match generates a flag for review — a thread, not a verdict." },
            ].map(({ n, Icon, title, body }) => (
              <div key={n}>
                <p className="font-serif text-5xl font-bold text-[#e8edf4] leading-none mb-3 select-none">{n}</p>
                <Icon size={18} className="text-[#0047b9] mb-3 stroke-[1.5]" />
                <p className="text-sm font-bold text-[#0d1117] mb-1">{title}</p>
                <p className="text-[12px] text-[#5b6478] leading-snug">{body}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 3 — LATEST CONNECTIONS (feed)
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="border-b border-[#e8edf4] px-6 md:px-10 py-14">
        <div className="max-w-5xl mx-auto">

          <div className="grid md:grid-cols-[280px_1fr] gap-10 items-start">
            {/* left */}
            <div className="md:sticky md:top-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#0047b9] mb-4">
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
              <div className="w-8 h-[2px] bg-[#0047b9] mb-4" />
              {feat?.inputs?.tender_company && (
                <p className="text-sm text-[#5b6478] leading-snug mb-1">
                  declared interest in
                </p>
              )}
              {feat?.inputs?.tender_company && (
                <p className="text-sm font-semibold text-[#0d1117] leading-snug mb-4">
                  {feat.inputs.tender_company}
                </p>
              )}
              <Link
                href="/flags"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0047b9] hover:gap-2 transition-all"
              >
                All {totalFlagged > 0 ? totalFlagged : ""} records <ArrowRight size={10} />
              </Link>
            </div>

            {/* right: feed */}
            <div>
              <HomeFeed flags={topFlags} totalFlagged={totalFlagged} fetchError={!!error} />
            </div>
          </div>

        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          CTA BAND — blue
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="bg-[#0047b9] px-6 md:px-10 py-12">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="font-serif text-3xl font-bold text-white leading-tight mb-2">
              Search the records.<br />
              Pull a thread.
            </h2>
            <p className="text-white/60 text-sm leading-relaxed">
              Every flag links back to the original parliamentary disclosure and
              the official tender award. All data is sourced from public records.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 md:justify-end">
            <Link
              href="/flags"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#0047b9] text-sm font-bold px-6 py-3 hover:bg-[#f0f4fb] transition-colors"
            >
              Browse all flags <ArrowRight size={14} />
            </Link>
            <Link
              href="/disclosures"
              className="inline-flex items-center justify-center gap-2 border border-white/30 text-white text-sm font-semibold px-6 py-3 hover:bg-white/10 transition-colors"
            >
              Search disclosures
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-[#e8edf4] px-6 md:px-10 py-6">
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
