"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronRight } from "lucide-react";
import { catMeta, partyAbbr, partyChipClass } from "@/lib/fmt";
import type { Disclosure, MP, MPGroup, AllianceSection } from "@/lib/types/disclosures";

type Props = {
  byAlliance: AllianceSection[];
};

// ── component ─────────────────────────────────────────────────────────────────

export function DisclosuresClient({ byAlliance }: Props) {
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!q) return byAlliance;
    return byAlliance
      .map(({ alliance, groups }) => ({
        alliance,
        groups: groups
          .map(({ mp, disclosures, totalValue }) => {
            const name = (mp.known_as ?? mp.full_name).toLowerCase();
            const party = (mp.party ?? "").toLowerCase();
            const mpMatches = name.includes(q) || party.includes(q);
            const matchedDisclosures = mpMatches
              ? disclosures
              : disclosures.filter(
                  (d) =>
                    (d.counterparty ?? "").toLowerCase().includes(q) ||
                    (d.description ?? "").toLowerCase().includes(q) ||
                    d.category.toLowerCase().includes(q) ||
                    catMeta(d.category).label.toLowerCase().includes(q),
                );
            if (matchedDisclosures.length === 0) return null;
            return { mp, disclosures: matchedDisclosures, totalValue };
          })
          .filter(Boolean) as MPGroup[],
      }))
      .filter((s) => s.groups.length > 0);
  }, [byAlliance, q]);

  const totalMps = filtered.reduce((s, s2) => s + s2.groups.length, 0);
  const totalDisclosures = filtered.reduce(
    (s, s2) => s + s2.groups.reduce((s3, g) => s3 + g.disclosures.length, 0),
    0,
  );

  return (
    <>
      {/* Search bar */}
      <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8891a6]" />
          <input
            type="search"
            placeholder="Search MP name, party, company, description, interest type…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-[#dde3ee] rounded-[28px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] focus:outline-none focus:border-[#0047b9]"
          />
        </div>
        {q && (
          <p className="text-xs text-[#8891a6] mt-2">
            {totalMps} member{totalMps !== 1 ? "s" : ""} · {totalDisclosures} disclosure{totalDisclosures !== 1 ? "s" : ""} match
          </p>
        )}
      </div>

      {/* Feed */}
      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 space-y-8">
        {filtered.length === 0 && (
          <div className="text-center py-16 text-[#8891a6]">
            <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No disclosures match your search.</p>
          </div>
        )}

        {filtered.map(({ alliance, groups: allianceGroups }) => (
          <section key={alliance.key}>
            {/* Alliance section header — hairline rule, no background fill */}
            <div className="flex items-center gap-4 mb-4">
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#0047b9]">
                {alliance.abbr}
              </span>
              <span className="text-[11px] font-semibold text-[#8891a6] hidden sm:inline">
                {alliance.label}
              </span>
              <div className="flex-1 h-px bg-[#dde3ee]" />
              <span className="text-[10px] font-semibold text-[#8891a6]">
                {allianceGroups.length} member{allianceGroups.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="space-y-3">
              {allianceGroups.map(({ mp, disclosures: rows, totalValue }) => (
                <MPCard key={mp.id} mp={mp} rows={rows} totalValue={totalValue} highlight={q} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────────

const NA_TOKENS = new Set([
  "n/a", "na", "none", "nil", "not applicable", "-", "—",
  "nothing to disclose", "no disclosure", "not disclosed", "no",
]);

function isBlank(s: string | null | undefined): boolean {
  if (!s) return true;
  const t = s.trim().toLowerCase();
  if (t === "") return true;
  if (NA_TOKENS.has(t)) return true;
  const parts = t.split(/\s*[—\-·\/,;]\s*/).map((p) => p.trim()).filter(Boolean);
  return parts.length > 0 && parts.every((p) => NA_TOKENS.has(p));
}

function hasContent(r: Disclosure): boolean {
  return !isBlank(r.counterparty) || !isBlank(r.description) || r.value_zar !== null;
}

// ── MPCard ────────────────────────────────────────────────────────────────────

function MPCard({ mp, rows, totalValue, highlight }: { mp: MP; rows: Disclosure[]; totalValue: number; highlight: string }) {
  const displayName = mp.known_as ?? mp.full_name;
  const abbr = partyAbbr(mp.party);

  const byCat = new Map<string, Disclosure[]>();
  for (const r of rows) {
    if (!hasContent(r)) continue;
    if (!byCat.has(r.category)) byCat.set(r.category, []);
    byCat.get(r.category)!.push(r);
  }

  if (byCat.size === 0) return null;

  const visibleCount = [...byCat.values()].reduce((s, arr) => s + arr.length, 0);

  return (
    <div className="bg-white border border-[#dde3ee] rounded-xl overflow-hidden">
      {/* card header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#dde3ee]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-serif font-semibold text-sm text-[#1c2333] truncate">
            {displayName}
          </span>
          {abbr && (
            <span className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-bold ${partyChipClass(abbr)}`}>
              {abbr}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {totalValue > 0 && (
            <span className="text-[11px] font-mono font-semibold text-[#0047b9] border border-[#0047b9] px-1.5 py-0.5 tabular-nums">
              R{totalValue.toLocaleString("en-ZA", { maximumFractionDigits: 0 })}
            </span>
          )}
          <span className="text-[11px] text-[#8891a6] font-mono">{visibleCount}</span>
          <ChevronRight size={13} className="text-[#c5cad6]" />
        </div>
      </div>

      {/* disclosure rows */}
      <div className="divide-y divide-[#eef1f7]">
        {[...byCat.entries()].map(([cat, catRows]) => {
          const { label, Icon } = catMeta(cat);
          return (
            <div key={cat} className="px-4 py-2.5">
              {/* category label — single style: no rainbow */}
              <div className="inline-flex items-center gap-1 bg-[#e7f0fc] text-[#0047b9] rounded-full px-2.5 py-0.5 text-[10px] font-semibold mb-1.5">
                <Icon size={10} />
                {label}
              </div>
              <div className="space-y-1">
                {catRows.map((r) => (
                  <div key={r.id} className="flex items-baseline justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1">
                      {!isBlank(r.counterparty) && (
                        <span className="font-medium text-[#1c2333]">{r.counterparty}</span>
                      )}
                      {!isBlank(r.counterparty) && !isBlank(r.description) && (
                        <span className="text-[#c5cad6] mx-1">·</span>
                      )}
                      {!isBlank(r.description) && (
                        <span className="text-[#5b6478]">{r.description}</span>
                      )}
                    </div>
                    {r.value_zar !== null && (
                      <span className="font-mono font-semibold tabular-nums text-[#1c2333] whitespace-nowrap flex-shrink-0">
                        R{Number(r.value_zar).toLocaleString("en-ZA")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
