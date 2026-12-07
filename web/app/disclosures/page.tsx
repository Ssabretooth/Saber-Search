import Link from "next/link";
import { FileText, Users, DollarSign, LayoutGrid } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { CAT_META } from "@/lib/fmt";
import { DisclosuresClient } from "./DisclosuresClient";
import type { Disclosure, MP, MPGroup } from "@/lib/types/disclosures";

export const dynamic = "force-dynamic";

// ── party alliances ──────────────────────────────────────────────────────────

interface Alliance {
  key: string;
  label: string;
  abbr: string;
  accent: string;
  bg: string;
  border: string;
  match: (p: string | null) => boolean;
}

const ALLIANCES: Alliance[] = [
  {
    // "ALLIANCE" contains "ANC" as a substring — word-boundary regex avoids
    // "Democratic Alliance" and "Patriotic Alliance" being matched here.
    key: "anc", label: "African National Congress", abbr: "ANC",
    accent: "text-green-800", bg: "bg-green-50", border: "border-green-200",
    match: (p) => !!p && (/\bANC\b/i.test(p) || p.toUpperCase().includes("AFRICAN NATIONAL CONGRESS")),
  },
  {
    key: "da", label: "Democratic Alliance", abbr: "DA",
    accent: "text-blue-800", bg: "bg-blue-50", border: "border-blue-200",
    match: (p) => !!p && (p.toUpperCase().includes("DEMOCRATIC ALLIANCE") || /\bDA\b/i.test(p)),
  },
  {
    key: "eff", label: "Economic Freedom Fighters", abbr: "EFF",
    accent: "text-red-800", bg: "bg-red-50", border: "border-red-200",
    match: (p) => !!p && (/\bEFF\b/i.test(p) || p.toUpperCase().includes("ECONOMIC FREEDOM")),
  },
  {
    key: "mk", label: "uMkhonto we Sizwe", abbr: "MK",
    accent: "text-purple-800", bg: "bg-purple-50", border: "border-purple-200",
    match: (p) => !!p && (p.toUpperCase().includes("UMKHONTO") || /\bMKP?\b/i.test(p)),
  },
  {
    key: "ifp", label: "Inkatha Freedom Party", abbr: "IFP",
    accent: "text-orange-800", bg: "bg-orange-50", border: "border-orange-200",
    match: (p) => !!p && (/\bIFP\b/i.test(p) || p.toUpperCase().includes("INKATHA")),
  },
  {
    key: "actionsa", label: "ActionSA", abbr: "ActionSA",
    accent: "text-sky-800", bg: "bg-sky-50", border: "border-sky-200",
    match: (p) => !!p && p.toUpperCase().includes("ACTIONSA"),
  },
  {
    key: "pa", label: "Patriotic Alliance", abbr: "PA",
    accent: "text-rose-800", bg: "bg-rose-50", border: "border-rose-200",
    match: (p) => !!p && p.toUpperCase().includes("PATRIOTIC ALLIANCE"),
  },
  {
    key: "acdp", label: "African Christian Democratic Party", abbr: "ACDP",
    accent: "text-indigo-800", bg: "bg-indigo-50", border: "border-indigo-200",
    match: (p) => !!p && (/\bACDP\b/i.test(p) || p.toUpperCase().includes("AFRICAN CHRISTIAN")),
  },
  {
    key: "other", label: "Other Parties", abbr: "Other",
    accent: "text-slate-700", bg: "bg-slate-50", border: "border-slate-200",
    match: (p) => {
      if (!p) return false;
      const u = p.toUpperCase();
      return !(/\bANC\b/i.test(p) || u.includes("AFRICAN NATIONAL CONGRESS"))
        && !(u.includes("DEMOCRATIC ALLIANCE") || /\bDA\b/i.test(p))
        && !(/\bEFF\b/i.test(p) || u.includes("ECONOMIC FREEDOM"))
        && !(u.includes("UMKHONTO") || /\bMKP?\b/i.test(p))
        && !(/\bIFP\b/i.test(p) || u.includes("INKATHA"))
        && !u.includes("ACTIONSA")
        && !u.includes("PATRIOTIC ALLIANCE")
        && !(/\bACDP\b/i.test(p) || u.includes("AFRICAN CHRISTIAN"));
    },
  },
  {
    key: "unknown", label: "Independent / Unknown", abbr: "Independent",
    accent: "text-zinc-600", bg: "bg-zinc-50", border: "border-zinc-200",
    match: (p) => !p,
  },
];

function allianceFor(party: string | null): Alliance {
  return ALLIANCES.find((a) => a.match(party)) ?? ALLIANCES[ALLIANCES.length - 1];
}

// ── page ─────────────────────────────────────────────────────────────────────

export default async function DisclosuresPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category: catFilter } = await searchParams;
  const supabase = getSupabase();

  let query = supabase
    .from("v_disclosures_public")
    .select("id, mp_id, category, description, counterparty, value_zar")
    .order("mp_id");

  if (catFilter && catFilter !== "all") {
    query = query.eq("category", catFilter);
  }

  // Paginate to cover all rows — 5900+ after adding land_property section.
  // PostgREST caps anon responses at 1000 rows per request regardless of range.
  const PAGE = 1000;
  const allDisclosures: Disclosure[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data: page, error: pageErr } = await query.range(offset, offset + PAGE - 1);
    if (pageErr) throw new Error(`Failed to load disclosures: ${pageErr.message}`);
    if (!page || page.length === 0) break;
    allDisclosures.push(...(page as Disclosure[]));
    if (page.length < PAGE) break;
  }

  const mpIds = [...new Set(allDisclosures.map((d) => d.mp_id))];
  const { data: mpsRaw, error: mpErr } = mpIds.length
    ? await supabase
        .from("v_mps_public")
        .select("id, full_name, known_as, party, chamber")
        .in("id", mpIds)
    : { data: [], error: null };
  if (mpErr) throw new Error(`Failed to load MP data: ${mpErr.message}`);

  const mpById = new Map<string, MP>((mpsRaw ?? []).map((m) => [m.id, m as MP]));

  // Build MP groups
  const groups = new Map<string, MPGroup>();
  for (const d of allDisclosures) {
    const mp = mpById.get(d.mp_id);
    if (!mp) continue;
    if (!groups.has(d.mp_id)) groups.set(d.mp_id, { mp, disclosures: [], totalValue: 0 });
    const g = groups.get(d.mp_id)!;
    g.disclosures.push(d);
    if (d.value_zar) g.totalValue += Number(d.value_zar);
  }

  const allGroups = [...groups.values()].sort((a, b) =>
    (a.mp.full_name ?? "").localeCompare(b.mp.full_name ?? "")
  );

  // Strip `match` fn before passing to client component (functions are not serializable)
  const byAlliance = ALLIANCES.map(({ match: _match, ...alliance }) => ({
    alliance,
    groups: allGroups.filter((g) => allianceFor(g.mp.party).key === alliance.key),
  })).filter((s) => s.groups.length > 0);

  const totalDisclosures = allDisclosures.length;
  const totalValue = allGroups.reduce((s, g) => s + g.totalValue, 0);
  const memberCount = allGroups.length;

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ── Hero ── */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 pt-7 pb-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-teal-600 mb-1.5">
            2026 Register of Members&apos; Interests
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mb-5">
            Financial Disclosures
          </h1>

          {/* Stats — 1 col on xs, 3 on sm+ */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-5">
            <StatTile Icon={LayoutGrid} label="Declarations" value={totalDisclosures.toLocaleString()} />
            <StatTile Icon={Users}      label="Members"      value={memberCount.toLocaleString()} />
            <StatTile
              Icon={DollarSign}
              label="Declared"
              value={`R${(totalValue / 1_000_000).toFixed(1)}M`}
            />
          </div>

          {/* Category filter — horizontal scroll on mobile */}
          <div className="-mx-4 px-4 overflow-x-auto">
            <div className="flex gap-2 pb-1 w-max sm:w-auto sm:flex-wrap">
              <FilterPill label="All" href="/disclosures" active={!catFilter || catFilter === "all"} />
              {Object.entries(CAT_META).map(([key, meta]) => (
                <FilterPill
                  key={key}
                  label={meta.label}
                  href={`/disclosures?category=${key}`}
                  active={catFilter === key}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Feed grouped by party alliance (client-rendered with search) ── */}
      <DisclosuresClient byAlliance={byAlliance} />

      <div className="max-w-4xl mx-auto px-4 pb-10 text-[11px] text-slate-400 leading-relaxed">
        Source: Parliament Register of Members&apos; Interests, June 2026. Figures reproduced
        from official public records. Statistical observations are not findings of wrongdoing.
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatTile({ Icon, label, value }: { Icon: typeof FileText; label: string; value: string }) {
  return (
    <div className="bg-slate-50 border rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
      <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0">
        <Icon className="text-teal-600" size={14} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] sm:text-xs text-slate-500 font-medium leading-tight truncate">{label}</p>
        <p className="text-lg sm:text-xl font-bold text-slate-900 leading-tight tabular-nums">{value}</p>
      </div>
    </div>
  );
}

function FilterPill({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
        active
          ? "bg-teal-600 text-white shadow-sm"
          : "bg-white border border-slate-200 text-slate-600 hover:border-teal-400 hover:text-teal-700"
      }`}
    >
      {label}
    </Link>
  );
}
