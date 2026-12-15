import { getSupabase } from "@/lib/supabase";
import { Info } from "lucide-react";
import { TendersClient } from "./TendersClient";
import { fmtAmount, PARTY_CHIP, partyAbbr } from "@/lib/fmt";
import type { ProcurementFlagPublic as ProcurementFlag } from "@/lib/types/database";

export const dynamic = "force-dynamic";

// ── helpers ──────────────────────────────────────────────────────────────────

/** Strip surrounding parens, normalise case for grouping */
function normaliseKey(s: string): string {
  return s.replace(/^\(|\)$/g, "").trim().toUpperCase();
}

// ── page ─────────────────────────────────────────────────────────────────────

export default async function TendersPage() {
  const supabase = getSupabase();
  const { data: raw, error } = await supabase
    .from("v_procurement_flags_public")
    .select("*")
    .order("tender_amount_zar", { ascending: false });
  if (error) throw new Error(`Procurement flags: ${error.message}`);
  const flags = raw ?? [];

  // ── aggregate by normalised company name ───────────────────────────────────
  type CompanyGroup = {
    displayName: string;
    amount: number;
    awardDate: string | null;
    department: string | null;
    mps: { id: string; name: string; party: string | null; category: string | null }[];
    categories: Set<string>;
  };

  const groupMap = new Map<string, CompanyGroup>();
  for (const f of flags) {
    const key = normaliseKey(f.tender_company ?? "Unknown");
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        displayName: (f.tender_company ?? "Unknown").replace(/^\(|\)$/g, "").trim(),
        amount: parseFloat(f.tender_amount_zar ?? "0") || 0,
        awardDate: f.award_date,
        department: f.department,
        mps: [],
        categories: new Set(),
      });
    }
    const g = groupMap.get(key)!;
    if (f.mp_name && !g.mps.find((m) => m.id === f.mp_id)) {
      g.mps.push({ id: f.mp_id, name: f.mp_name, party: f.mp_party, category: f.disclosure_category });
    }
    if (f.disclosure_category) g.categories.add(f.disclosure_category);
    // keep largest amount per group
    const a = parseFloat(f.tender_amount_zar ?? "0") || 0;
    if (a > g.amount) {
      g.amount = a;
      g.awardDate = f.award_date;
      g.department = f.department;
    }
  }

  const companies = [...groupMap.values()].sort((a, b) => b.amount - a.amount);
  const maxAmount = companies[0]?.amount ?? 1;

  // ── top-level stats ────────────────────────────────────────────────────────
  const totalFlagged = flags.length;
  const uniqueMps = new Set(flags.filter((f) => f.mp_name).map((f) => f.mp_id)).size;
  const uniqueCompanies = companies.length;
  const totalValue = companies.reduce((s, c) => s + c.amount, 0);

  // party breakdown of named MPs
  const partyCounts: Record<string, number> = {};
  flags.forEach((f) => {
    if (!f.mp_name) return;
    const a = partyAbbr(f.mp_party) ?? "Other";
    partyCounts[a] = (partyCounts[a] ?? 0) + 1;
  });
  const partyTotal = Object.values(partyCounts).reduce((s, v) => s + v, 0);

  return (
    <div className="min-h-screen bg-[#f6f8fc]">

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <div className="bg-[#0047b9] px-4 pt-8 pb-0 md:px-10 md:pt-12 overflow-x-hidden">
        <div className="max-w-5xl mx-auto">

          <p className="font-mono text-[9px] font-bold tracking-[0.22em] text-white/40 uppercase mb-4">
            Procurement cross-reference
          </p>

          <div className="flex items-end justify-between gap-4 mb-4">
            <h1 className="font-serif text-[2rem] md:text-5xl font-bold tracking-tight text-white leading-[1.04]">
              Follow the Tender
            </h1>
            <p className="hidden md:block text-white/50 text-sm max-w-xs leading-relaxed text-right">
              Declared interests matched against contract awards. Signal to investigate, not an allegation.
            </p>
          </div>

          <p className="md:hidden text-white/50 text-xs leading-relaxed mb-5">
            Declared interests matched against contract awards. Signal to investigate, not an allegation.
          </p>

          {/* stats — 2×2 grid with hairline dividers (aligned) */}
          <div className="grid grid-cols-2 gap-px bg-white/15 mt-2 md:mt-6 -mx-4 md:mx-0">
            {[
              { label: "Connections",        value: totalFlagged.toString() },
              { label: "MPs involved",       value: uniqueMps.toString() },
              { label: "Companies",          value: uniqueCompanies.toString() },
              { label: "Total flagged value",value: fmtAmount(totalValue) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-[#0047b9] px-4 py-4 md:py-5">
                <p className="font-mono text-2xl md:text-[2rem] font-bold text-white tabular-nums leading-none">
                  {value}
                </p>
                <p className="font-mono text-[9px] text-white/40 mt-1.5 tracking-[0.1em] uppercase">{label}</p>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* ── PARTY SPLIT ──────────────────────────────────────────────────── */}
      {partyTotal > 0 && (
        <div className="max-w-5xl mx-auto px-6 md:px-10 mt-6">
          <div className="bg-white border border-[#dde3ee] rounded-xl px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8891a6] mb-3">Party breakdown of flagged MPs</p>
            <div className="flex h-3 rounded-full overflow-hidden gap-px">
              {Object.entries(partyCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([party, count]) => {
                  const chip = PARTY_CHIP[party] ?? { dot: "bg-[#8891a6]" };
                  return (
                    <div
                      key={party}
                      className={`${chip.dot} transition-all`}
                      style={{ width: `${(count / partyTotal) * 100}%` }}
                      title={`${party}: ${count} connection${count !== 1 ? "s" : ""}`}
                    />
                  );
                })}
            </div>
            <div className="flex flex-wrap gap-4 mt-3">
              {Object.entries(partyCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([party, count]) => {
                  const chip = PARTY_CHIP[party] ?? { bg: "bg-[#f0f4fb]", text: "text-[#1c2333]", dot: "bg-[#8891a6]" };
                  return (
                    <div key={party} className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${chip.dot}`} />
                      <span className="text-xs text-[#5b6478] font-medium">{party}</span>
                      <span className="text-xs text-[#8891a6]">{count}</span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ── DISCLAIMER ───────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-6 md:px-10 mt-4">
        <div className="flex items-start gap-3 bg-[#e7f0fc] border border-[#dde3ee] border-l-4 border-l-[#0047b9] rounded-xl px-4 py-3">
          <Info size={14} className="text-[#0047b9] mt-0.5 shrink-0" />
          <p className="text-xs text-[#374151] leading-relaxed">
            <strong>Algorithmic matching.</strong> Flags are generated by name-normalisation + fuzzy match, not manual verification.
            A flag means an MP <em>declared</em> an interest in a company that received a government contract. MPs are
            legally required to make these declarations. Absence of a flag does not mean no conflict exists.
          </p>
        </div>
      </div>

      {/* ── COMPANY CARDS ────────────────────────────────────────────────── */}
      <TendersClient
        companies={companies.map((co) => ({ ...co, categories: [...co.categories] }))}
        maxAmount={maxAmount}
      />

      {/* footer */}
      <div className="max-w-5xl mx-auto px-6 md:px-10 pb-10 text-center">
        <p className="text-xs text-[#8891a6]">
          Sources: Parliament Register of Members&rsquo; Interests &middot; National Treasury OCDS API &middot; Open Contracting Partnership
          &middot; Data coverage: 2023–2026 &middot; {flags.length} connections computed across 6 964 tender awards
        </p>
      </div>
    </div>
  );
}
