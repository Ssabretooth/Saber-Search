"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ArrowUpRight, ArrowDownUp } from "lucide-react";
import {
  fmtAmount, fmtDateShort, partyAbbr,
  partyChipClass, catMeta, cleanName,
} from "@/lib/fmt";
import type { FlagRow } from "./page";

type Props = { flags: FlagRow[] };

type SortMode = "value" | "latest";

export function FlagsClient({ flags }: Props) {
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("value");

  const deduped = useMemo(() => {
    const procFlags = flags.filter((f) => f.flag_type === "procurement_relationship");

    // Sort first — determines which duplicate wins (highest-value or most-recent)
    const sorted = [...procFlags].sort((a, b) => {
      if (sortMode === "latest") {
        return (
          new Date(b.flagged_at ?? 0).getTime() -
          new Date(a.flagged_at ?? 0).getTime()
        );
      }
      return (
        (parseFloat(b.inputs?.tender_amount_zar ?? "0") || 0) -
        (parseFloat(a.inputs?.tender_amount_zar ?? "0") || 0)
      );
    });

    // Deduplicate: keep first (best) row per MP × company
    const seen = new Set<string>();
    return sorted.filter((f) => {
      const k = `${f.subject_id}|${f.inputs?.tender_company}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [flags, sortMode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return deduped;
    return deduped.filter((f) => {
      const i = f.inputs ?? {};
      const abbr = partyAbbr(i.mp_party) ?? "";
      const { label } = catMeta(i.disclosure_category);
      return (
        (i.mp_name ?? "").toLowerCase().includes(q) ||
        (i.mp_party ?? "").toLowerCase().includes(q) ||
        abbr.toLowerCase().includes(q) ||
        (i.tender_company ?? "").toLowerCase().includes(q) ||
        (i.department ?? "").toLowerCase().includes(q) ||
        (i.disclosure_category ?? "").toLowerCase().includes(q) ||
        label.toLowerCase().includes(q) ||
        (f.public_text ?? "").toLowerCase().includes(q)
      );
    });
  }, [deduped, search]);

  if (deduped.length === 0) return null;

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
          {deduped.length} unique MP × company pairs
        </span>
        <div className="flex items-center gap-3">
          {/* sort toggle */}
          <div className="flex items-center gap-1 border border-[#D6D2C4] bg-white">
            <ArrowDownUp size={9} className="text-[#9A9490] ml-2" />
            {(["value", "latest"] as SortMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setSortMode(mode)}
                className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  sortMode === mode
                    ? "bg-[#1A3832] text-[#F5F3EC]"
                    : "text-[#6B6660] hover:bg-[#F9F7F3]"
                }`}
              >
                {mode === "value" ? "By value" : "Latest"}
              </button>
            ))}
          </div>
          <Link
            href="/tenders"
            className="text-[11px] font-semibold text-stone-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
          >
            Full tender analysis <ArrowUpRight size={10} />
          </Link>
        </div>
      </div>

      {/* search */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <input
          type="search"
          placeholder="Search MP, company, party, department…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-900"
        />
      </div>

      {search && (
        <p className="text-[11px] text-stone-400 mb-3">
          {filtered.length} of {deduped.length} match
        </p>
      )}

      {/* column headers */}
      <div className="hidden md:grid grid-cols-[1fr_1fr_auto_auto] gap-4 px-4 pb-2 border-b border-stone-200">
        {["Member of Parliament", "Company", "Value", "Interest"].map((h) => (
          <span key={h} className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{h}</span>
        ))}
      </div>

      <div className="divide-y divide-stone-100 border border-stone-200 border-t-0 bg-white">
        {filtered.map((flag) => {
          const abbr = partyAbbr(flag.inputs?.mp_party);
          const chipClass = partyChipClass(abbr);
          const rawAmount = parseFloat(flag.inputs?.tender_amount_zar ?? "0") || 0;
          const heatDot = rawAmount >= 1e9 ? "bg-red-500"
            : rawAmount >= 5e8 ? "bg-orange-400"
            : rawAmount >= 1e8 ? "bg-amber-400"
            : "bg-stone-300";
          const { label: catLabel, Icon: CatIcon, color: catColor, bg: catBg, border: catBorder } =
            catMeta(flag.inputs?.disclosure_category);

          return (
            <div
              key={flag.id}
              className="flex flex-col md:grid md:grid-cols-[1fr_1fr_auto_auto] gap-2 md:gap-4 md:items-center px-4 py-3"
            >
              {/* MP */}
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-2 h-2 rounded-full shrink-0 ${heatDot}`} />
                {flag.inputs?.mp_name ? (
                  <Link
                    href={`/flags/${flag.id}`}
                    className="text-sm font-semibold text-slate-900 hover:text-slate-600 truncate flex items-center gap-1 transition-colors"
                  >
                    {cleanName(flag.inputs.mp_name)}
                    <ArrowUpRight size={10} className="opacity-30 shrink-0" />
                  </Link>
                ) : (
                  <Link
                    href={`/flags/${flag.id}`}
                    className="text-sm text-stone-400 italic hover:text-slate-700 flex items-center gap-1 transition-colors"
                  >
                    View flag <ArrowUpRight size={10} className="opacity-30 shrink-0" />
                  </Link>
                )}
                {abbr && (
                  <span className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-bold ${chipClass}`}>
                    {abbr}
                  </span>
                )}
              </div>

              {/* company */}
              <div className="min-w-0">
                <p className="text-sm text-slate-800 font-semibold truncate">
                  {(flag.inputs?.tender_company ?? "—").replace(/^\(|\)$/g, "")}
                </p>
                {flag.inputs?.department && (
                  <p className="text-[11px] text-stone-400 truncate">{flag.inputs.department}</p>
                )}
              </div>

              {/* amount */}
              <div className="text-sm font-black tabular-nums text-slate-900 text-right whitespace-nowrap">
                {fmtAmount(flag.inputs?.tender_amount_zar)}
                {flag.inputs?.award_date && (
                  <span className="block text-[11px] text-stone-400 font-normal">
                    {fmtDateShort(flag.inputs.award_date)}
                  </span>
                )}
              </div>

              {/* category */}
              <div className={`self-start flex items-center gap-1 border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${catColor} ${catBg} ${catBorder}`}>
                <CatIcon size={10} />
                {catLabel}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="py-10 text-center text-stone-400">
            <p className="text-sm">No flags match &ldquo;{search}&rdquo;</p>
          </div>
        )}
      </div>
    </section>
  );
}
