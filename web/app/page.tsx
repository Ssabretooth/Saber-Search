import Link from "next/link";
import { ShieldAlert, ArrowRight, FileText, Search } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { cleanName, fmtAmount } from "@/lib/get-flag";
import { HomeClient } from "./HomeClient";

export const dynamic = "force-dynamic";

// ── types ─────────────────────────────────────────────────────────────────────

type TopFlag = {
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
  } | null;
};

// ── helpers ───────────────────────────────────────────────────────────────────

function partyAbbr(party: string | null | undefined): string | null {
  if (!party) return null;
  const u = party.toUpperCase();
  if (/\bANC\b/.test(u)) return "ANC";
  if (u.includes("DEMOCRATIC ALLIANCE") || /\bDA\b/.test(u)) return "DA";
  if (/\bEFF\b/.test(u)) return "EFF";
  if (/\bMK\b/.test(u) || u.includes("UMKHONTO")) return "MK";
  if (/\bIFP\b/.test(u)) return "IFP";
  if (u.includes("ACTIONSA")) return "ActionSA";
  if (u.includes("PATRIOTIC ALLIANCE")) return "PA";
  if (/\bACDP\b/.test(u)) return "ACDP";
  return null;
}

const PARTY_DOT: Record<string, string> = {
  ANC: "bg-green-500", DA: "bg-blue-500", EFF: "bg-red-500",
  MK: "bg-purple-500", IFP: "bg-orange-500",
};

function fmtDateShort(d: string | null | undefined): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-ZA", { year: "numeric", month: "short" });
}

// ── page ──────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const supabase = getSupabase();

  // Top 10 procurement flags ordered by tender value descending.
  // Deduplicated by (subject_id, tender_company) to avoid same MP × company duplication.
  const { data: rawFlags } = await supabase
    .from("v_flags_public")
    .select("id, public_text, inputs")
    .eq("flag_type", "procurement_relationship")
    .order("inputs->tender_amount_zar", { ascending: false })
    .limit(50) as unknown as { data: TopFlag[] | null };

  // Client-side dedupe: highest-value row per (subject MP name × company)
  const seen = new Set<string>();
  const topFlags: TopFlag[] = [];
  for (const f of rawFlags ?? []) {
    const key = `${f.inputs?.mp_name ?? ""}|${f.inputs?.tender_company ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    topFlags.push(f);
    if (topFlags.length === 10) break;
  }

  const totalFlagged = rawFlags?.length ?? 0;

  return (
    <div className="max-w-4xl mx-auto">

      {/* ── masthead ── */}
      <div className="bg-[#0d0d0d] text-white px-7 py-10 mb-8 -mx-4 sm:-mx-8">
        <div className="max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-stone-500 mb-4">
            South African Parliamentary Accountability
          </p>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-none text-white mb-4">
            Follow the money.<br />
            <span className="text-red-500">Name the relationship.</span>
          </h1>
          <p className="text-sm text-stone-400 leading-relaxed max-w-lg">
            Cross-referencing Members of Parliament financial disclosures against
            government tender awards. All data sourced from official public records.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-[1fr_280px] gap-8 items-start">

        {/* ── left: findings feed ── */}
        <div>
          {/* section label */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert size={13} className="text-red-500" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-700">
                Latest findings
              </span>
              <span className="text-[10px] text-stone-400 font-mono ml-1">
                {totalFlagged} total
              </span>
            </div>
            <Link
              href="/flags"
              className="text-[11px] font-semibold text-stone-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
            >
              All findings <ArrowRight size={10} />
            </Link>
          </div>

          {/* flag list */}
          <div className="divide-y divide-stone-200 border border-stone-200 bg-white">
            {topFlags.length === 0 && (
              <p className="px-5 py-8 text-sm text-stone-400">No findings available.</p>
            )}
            {topFlags.map((flag, i) => {
              const inp = flag.inputs ?? {};
              const name = cleanName(inp.mp_name);
              const abbr = partyAbbr(inp.mp_party);
              const dot = abbr ? (PARTY_DOT[abbr] ?? "bg-stone-400") : "bg-stone-300";
              const amount = fmtAmount(inp.tender_amount_zar);
              const rawAmount = parseFloat(inp.tender_amount_zar ?? "0") || 0;
              // Heat: colour the amount by magnitude
              const amountColor = rawAmount >= 1e9 ? "text-red-600"
                : rawAmount >= 1e8 ? "text-orange-600"
                : rawAmount >= 1e7 ? "text-amber-700"
                : "text-slate-900";

              return (
                <Link
                  key={flag.id}
                  href={`/flags/${flag.id}`}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-stone-50 transition-colors group"
                >
                  {/* index */}
                  <span className="text-[11px] font-mono text-stone-300 w-4 shrink-0 text-right">
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  {/* party dot */}
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />

                  {/* names */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 group-hover:text-slate-700 leading-tight truncate">
                      {name || "Unknown Member"}
                    </p>
                    <p className="text-xs text-red-600 font-semibold truncate mt-0.5">
                      {inp.tender_company ?? "—"}
                    </p>
                    {inp.department && (
                      <p className="text-[11px] text-stone-400 truncate mt-0.5">
                        {inp.department}
                        {inp.award_date && (
                          <span className="ml-1.5 text-stone-300">· {fmtDateShort(inp.award_date)}</span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* amount */}
                  <div className="shrink-0 text-right">
                    <span className={`text-sm font-black tabular-nums ${amountColor}`}>
                      {amount}
                    </span>
                    {abbr && (
                      <p className="text-[10px] text-stone-400 font-semibold mt-0.5">{abbr}</p>
                    )}
                  </div>

                  <ArrowRight size={12} className="shrink-0 text-stone-300 group-hover:text-stone-600 transition-colors" />
                </Link>
              );
            })}
          </div>

          {/* disclaimer */}
          <p className="text-[10px] text-stone-400 mt-3 leading-relaxed">
            Auto-generated from official public records. Not an allegation of wrongdoing.
            Source: Parliament Register of Members&apos; Interests &amp; National Treasury eTenders.
          </p>
        </div>

        {/* ── right: search + nav + auth ── */}
        <div className="space-y-6">

          {/* quick nav */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">
              Explore
            </p>
            <div className="divide-y divide-stone-100 border border-stone-200 bg-white">
              {[
                { href: "/disclosures", label: "Financial Disclosures", sub: "5,905 declarations", Icon: FileText },
                { href: "/tenders",     label: "Follow the Tender",     sub: "6,964 awards",       Icon: Search },
                { href: "/flags",       label: "Alerts & Flags",        sub: `${totalFlagged} findings`, Icon: ShieldAlert },
              ].map(({ href, label, sub, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50 transition-colors group"
                >
                  <Icon size={13} className="text-stone-400 shrink-0 group-hover:text-slate-700" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800">{label}</p>
                    <p className="text-[10px] text-stone-400">{sub}</p>
                  </div>
                  <ArrowRight size={10} className="text-stone-300 group-hover:text-stone-600 shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          {/* search + auth (client) */}
          <HomeClient />
        </div>
      </div>

      {/* ── footer ── */}
      <footer className="mt-12 border-t border-stone-200 pt-5 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-slate-800 tracking-wide">PUBLIKEYE</p>
            <p className="text-[11px] text-stone-400 mt-0.5">
              Official public records. We make it findable.
            </p>
          </div>
          <nav className="flex gap-5">
            <Link href="/terms" className="text-xs text-stone-400 hover:text-slate-700 transition-colors">Terms</Link>
            <Link href="/about" className="text-xs text-stone-400 hover:text-slate-700 transition-colors">About</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
