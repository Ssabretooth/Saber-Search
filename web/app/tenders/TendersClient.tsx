"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";
import { PARTY_CHIP, fmtAmount, fmtDate, partyAbbr, catMeta, cleanName } from "@/lib/fmt";

type CompanyGroup = {
  displayName: string;
  amount: number;
  awardDate: string | null;
  department: string | null;
  mps: { id: string; name: string; party: string | null; category: string | null }[];
  categories: string[];
};

type Props = {
  companies: CompanyGroup[];
  maxAmount: number;
};

export function TendersClient({ companies, maxAmount }: Props) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((co) => {
      const catMatch = (cat: string) => {
        const m = catMeta(cat);
        return cat.toLowerCase().includes(q) || m.label.toLowerCase().includes(q);
      };
      return (
        co.displayName.toLowerCase().includes(q) ||
        (co.department ?? "").toLowerCase().includes(q) ||
        co.mps.some((mp) =>
          (mp.name ?? "").toLowerCase().includes(q) ||
          (mp.party ?? "").toLowerCase().includes(q) ||
          (partyAbbr(mp.party) ?? "").toLowerCase().includes(q) ||
          catMatch(mp.category ?? "")
        ) ||
        co.categories.some(catMatch)
      );
    });
  }, [companies, search]);

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 mt-6 pb-16 space-y-0">
      {/* search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8891a6]" />
        <input
          type="search"
          placeholder="Search company, MP name, party, department, interest type…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#dde3ee] rounded-[28px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] focus:outline-none focus:border-[#0047b9]"
        />
      </div>
      {search && (
        <p className="text-xs text-[#8891a6] mb-4">
          {filtered.length} of {companies.length} companies match
        </p>
      )}

      {/* column rule — desktop */}
      <div className="hidden md:grid grid-cols-[3rem_1fr_10rem] gap-0 pb-2 border-b-2 border-[#0047b9] mb-0">
        <span />
        {["Company / Awarding department", "Award value"].map((h) => (
          <span key={h} className="text-[10px] font-bold uppercase tracking-widest text-[#0047b9]">{h}</span>
        ))}
      </div>

      <div className="divide-y divide-[#dde3ee]">
        {filtered.map((co, idx) => {
          const pct = maxAmount > 0 ? (co.amount / maxAmount) * 100 : 0;
          const rank = companies.indexOf(co) + 1;
          const heatAccent = co.amount >= 1e9 ? "#9B1C1C"
            : co.amount >= 5e8 ? "#92400E"
            : co.amount >= 1e8 ? "#78350F"
            : "#0047b9";
          const heatBar = co.amount >= 1e9 ? "bg-[#9B1C1C]"
            : co.amount >= 5e8 ? "bg-[#92400E]"
            : co.amount >= 1e8 ? "bg-amber-500"
            : "bg-[#0047b9]";

          return (
            <div
              key={co.displayName + idx}
              className="bg-white rounded-xl border border-[#dde3ee] border-l-4 py-5 px-5 md:grid md:grid-cols-[3rem_1fr_10rem] md:gap-6 md:items-start"
              style={{ borderLeftColor: heatAccent }}
            >
              {/* rank spine */}
              <div className="hidden md:block pt-0.5">
                <span className="font-serif font-light text-[26px] leading-none text-[#dde3ee] select-none tabular-nums">
                  {String(rank).padStart(2, "0")}
                </span>
              </div>

              {/* company block */}
              <div className="min-w-0">
                <div className="flex items-baseline gap-3 mb-1 flex-wrap">
                  <span className="md:hidden text-[11px] font-mono text-[#c5cad6] select-none">
                    #{String(rank).padStart(2, "0")}
                  </span>
                  <h2 className="font-serif text-lg md:text-xl font-bold text-[#1c2333] leading-tight tracking-tight">
                    {co.displayName}
                  </h2>
                </div>
                {co.department && (
                  <p className="text-xs text-[#5b6478] mb-3">{co.department}</p>
                )}

                {/* value bar */}
                <div className="h-1 bg-[#dde3ee] mb-1 overflow-hidden">
                  <div className={`h-full ${heatBar} transition-all`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[10px] text-[#8891a6] mb-3">{pct.toFixed(0)}% of highest</p>

                {/* MPs */}
                {co.mps.length > 0 && (
                  <div className="mb-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#8891a6] mb-1.5">
                      {co.mps.length} MP{co.mps.length !== 1 ? "s" : ""} with declared interests
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {co.mps.map((mp) => {
                        const abbr = partyAbbr(mp.party);
                        const chip = (abbr !== null && PARTY_CHIP[abbr]) || { bg: "bg-[#eef1f7]", text: "text-[#374151]", dot: "bg-[#8891a6]", border: "" };
                        return (
                          <Link
                            key={mp.id}
                            href="/disclosures"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-70 border border-[#dde3ee] ${chip.bg} ${chip.text}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${chip.dot} shrink-0`} />
                            {cleanName(mp.name)}
                            {abbr && <span className="opacity-60">{abbr}</span>}
                            <ArrowUpRight size={9} className="opacity-40" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* category badges */}
                {co.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {co.categories.map((cat) => (
                      <span
                        key={cat}
                        className="bg-[#e7f0fc] text-[#0047b9] rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      >
                        {catMeta(cat).label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* amount column */}
              <div className="mt-4 md:mt-0 md:text-right">
                <p
                  className="text-2xl md:text-3xl font-black font-mono leading-none"
                  style={{ color: heatAccent }}
                >
                  {fmtAmount(co.amount)}
                </p>
                {co.awardDate && (
                  <p className="text-xs text-[#8891a6] font-mono mt-1">{fmtDate(co.awardDate)}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-16 text-center text-[#8891a6] border border-[#dde3ee] bg-[#f0f4fb]">
          <p className="text-sm">No companies match &ldquo;{search}&rdquo;</p>
        </div>
      )}
    </div>
  );
}
