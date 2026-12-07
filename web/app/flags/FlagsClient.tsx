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
      {/* toolbar */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#9A9490]">
          {deduped.length} unique MP × company pairs
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-0 border border-[#D6D2C4] bg-white">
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
            className="text-[11px] font-semibold text-[#9A9490] hover:text-[#1A3832] flex items-center gap-1 transition-colors"
          >
            Full tender analysis <ArrowUpRight size={10} />
          </Link>
        </div>
      </div>

      {/* search */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9A9490]" />
        <input
          type="search"
          placeholder="Search MP, company, party, department…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#D6D2C4] focus:outline-none focus:ring-1 focus:ring-[#1A3832]"
        />
      </div>

      {search && (
        <p className="text-[11px] text-[#9A9490] mb-3">
          {filtered.length} of {deduped.length} match
        </p>
      )}

      {/* table */}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-[#1A3832]">
            <th className="text-left pb-2 pl-4 text-[10px] font-bold uppercase tracking-widest text-[#1A3832] w-8 select-none" />
            <th className="text-left pb-2 text-[10px] font-bold uppercase tracking-widest text-[#1A3832]">
              Member of Parliament
            </th>
            <th className="hidden md:table-cell text-left pb-2 text-[10px] font-bold uppercase tracking-widest text-[#1A3832]">
              Company
            </th>
            <th className="text-right pb-2 pr-4 text-[10px] font-bold uppercase tracking-widest text-[#1A3832]">
              Value
            </th>
            <th className="hidden md:table-cell text-left pb-2 pl-4 text-[10px] font-bold uppercase tracking-widest text-[#1A3832]">
              Interest
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAE6DC]">
          {filtered.map((flag, i) => {
            const abbr = partyAbbr(flag.inputs?.mp_party);
            const chipClass = partyChipClass(abbr);
            const rawAmount = parseFloat(flag.inputs?.tender_amount_zar ?? "0") || 0;
            const heatColor = rawAmount >= 1e9 ? "text-[#9B1C1C]"
              : rawAmount >= 5e8 ? "text-[#92400E]"
              : rawAmount >= 1e8 ? "text-[#78350F]"
              : "text-[#1C1917]";
            const heatDot = rawAmount >= 1e9 ? "bg-[#9B1C1C]"
              : rawAmount >= 5e8 ? "bg-[#92400E]"
              : rawAmount >= 1e8 ? "bg-amber-500"
              : "bg-[#D6D2C4]";
            const { label: catLabel, Icon: CatIcon } = catMeta(flag.inputs?.disclosure_category);

            return (
              <tr
                key={flag.id}
                className="bg-[#F5F3EC] border-l-2 border-l-transparent hover:border-l-[#1A3832] hover:bg-[#EEF4F2] transition-colors group"
              >
                {/* rank */}
                <td className="pl-4 py-3 w-8">
                  <span className="font-serif font-light text-[18px] leading-none text-[#D6D2C4] tabular-nums select-none">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </td>

                {/* MP */}
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-2 min-w-0 mb-0.5">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${heatDot}`} />
                    {flag.inputs?.mp_name ? (
                      <Link
                        href={`/flags/${flag.id}`}
                        className="font-serif text-sm font-bold text-[#1C1917] hover:text-[#1A3832] truncate flex items-center gap-1 transition-colors"
                      >
                        {cleanName(flag.inputs.mp_name)}
                        <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-40 shrink-0 transition-opacity" />
                      </Link>
                    ) : (
                      <Link
                        href={`/flags/${flag.id}`}
                        className="text-sm text-[#9A9490] italic hover:text-[#1A3832] transition-colors"
                      >
                        View flag
                      </Link>
                    )}
                    {abbr && (
                      <span className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-bold ${chipClass}`}>
                        {abbr}
                      </span>
                    )}
                  </div>
                  {/* company shown on mobile only */}
                  <p className="md:hidden text-xs text-[#8B1A1A] font-semibold truncate pl-4">
                    {(flag.inputs?.tender_company ?? "—").replace(/^\(|\)$/g, "")}
                  </p>
                </td>

                {/* company — desktop */}
                <td className="hidden md:table-cell py-3 pr-3 border-r border-[#EAE6DC]">
                  <p className="font-serif text-sm text-[#1C1917] font-semibold truncate">
                    {(flag.inputs?.tender_company ?? "—").replace(/^\(|\)$/g, "")}
                  </p>
                  {flag.inputs?.department && (
                    <p className="text-[11px] text-[#9A9490] truncate">{flag.inputs.department}</p>
                  )}
                </td>

                {/* amount */}
                <td className="py-3 pr-4 text-right whitespace-nowrap border-r border-[#EAE6DC]">
                  <span className={`text-sm font-black font-mono ${heatColor}`}>
                    {fmtAmount(flag.inputs?.tender_amount_zar)}
                  </span>
                  {flag.inputs?.award_date && (
                    <span className="block text-[11px] text-[#9A9490] font-mono">
                      {fmtDateShort(flag.inputs.award_date)}
                    </span>
                  )}
                </td>

                {/* category */}
                <td className="hidden md:table-cell py-3 pl-4">
                  <span className="inline-flex items-center gap-1 border border-[#1A3832] text-[#1A3832] px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap">
                    <CatIcon size={10} />
                    {catLabel}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {filtered.length === 0 && (
        <div className="py-10 text-center text-[#9A9490] border border-[#D6D2C4] bg-[#F5F3EC]">
          <p className="text-sm">No flags match &ldquo;{search}&rdquo;</p>
        </div>
      )}
    </section>
  );
}
