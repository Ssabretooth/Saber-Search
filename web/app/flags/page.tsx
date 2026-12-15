import { getSupabase } from "@/lib/supabase";
import { fmtAmount } from "@/lib/fmt";
import {
  ShieldAlert, TrendingUp, Building2,
  FileText, CheckCircle2, Clock, Database,
} from "lucide-react";
import { FlagsClient } from "./FlagsClient";

export const dynamic = "force-dynamic";

export type FlagRow = {
  id: string;
  flag_type: string;
  public_text: string | null;
  rule_id: string | null;
  subject_id?: string;
  flagged_at?: string | null;
  inputs?: {
    mp_name?: string;
    mp_party?: string;
    tender_company?: string;
    tender_amount_zar?: string;
    award_date?: string;
    department?: string;
    disclosure_category?: string;
  };
};

const FLAG_TYPE_META: Record<string, {
  label: string;
  description: string;
  icon: typeof ShieldAlert;
  accent: string;
  bg: string;
  status: "active" | "planned";
}> = {
  procurement_relationship: {
    label: "Procurement Relationship",
    description: "MP's declared interest matches a government tender winner",
    icon: ShieldAlert,
    accent: "text-red-600",
    bg: "bg-red-50 border-red-200",
    status: "active",
  },
  asset_threshold: {
    label: "Asset Threshold",
    description: "Declared asset value crosses a materiality threshold",
    icon: TrendingUp,
    accent: "text-indigo-600",
    bg: "bg-indigo-50 border-indigo-200",
    status: "planned",
  },
  undisclosed_company: {
    label: "Undisclosed Company",
    description: "Company appears in CIPC records but not in MP's register",
    icon: Building2,
    accent: "text-orange-600",
    bg: "bg-orange-50 border-orange-200",
    status: "planned",
  },
  family_connection: {
    label: "Family Connection",
    description: "Surname overlap between MP and tender winner directors",
    icon: FileText,
    accent: "text-purple-600",
    bg: "bg-purple-50 border-purple-200",
    status: "planned",
  },
};

// ── page ─────────────────────────────────────────────────────────────────────

export default async function FlagsPage() {
  const supabase = getSupabase();

  // v_flags_public = review_flags filtered to status='published', inputs included.
  // Querying review_flags directly is blocked for anon (revoked in migration 0012).
  // Fetch without ordering — sort is applied client-side in FlagsClient
  // (JSONB .order() sorts as text, not numeric).
  const { data: rawFlags, error } = await supabase
    .from("v_flags_public")
    .select("id, flag_type, public_text, rule_id, subject_id, flagged_at, inputs")
    .limit(1000) as unknown as { data: FlagRow[] | null; error: unknown };

  if (error) throw new Error(`Failed to load flags: ${(error as { message?: string }).message ?? String(error)}`);
  const flags = rawFlags ?? [];

  // Group by flag_type
  const byType: Record<string, FlagRow[]> = {};
  for (const f of flags) {
    (byType[f.flag_type] ??= []).push(f);
  }

  const totalFlags = flags.length;
  const activeTypes = Object.keys(byType).length;

  // Compute total value of procurement flags
  const procFlags = byType["procurement_relationship"] ?? [];
  const seenAmounts = new Map<string, number>();
  procFlags.forEach((f) => {
    const co = f.inputs?.tender_company ?? "";
    const amt = parseFloat(f.inputs?.tender_amount_zar ?? "0") || 0;
    if (!seenAmounts.has(co) || amt > (seenAmounts.get(co) ?? 0)) seenAmounts.set(co, amt);
  });
  const totalProcValue = [...seenAmounts.values()].reduce((s, v) => s + v, 0);


  return (
    <div className="min-h-screen bg-[#f6f8fc] overflow-x-hidden">

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <div className="bg-[#0047b9] px-4 pt-8 pb-0 md:px-10 md:pt-12 overflow-x-hidden">
        <div className="max-w-5xl mx-auto">

          <p className="font-mono text-[9px] font-bold tracking-[0.22em] text-white/40 uppercase mb-4">
            Procurement cross-reference
          </p>

          <div className="flex items-end justify-between gap-4 mb-4">
            <h1 className="font-serif text-[2rem] md:text-5xl font-bold tracking-tight text-white leading-[1.04]">
              Alerts &amp; Flags
            </h1>
            <p className="hidden md:block text-white/50 text-sm max-w-xs leading-relaxed text-right">
              Each flag is a declared interest matched to a contract award. A signal, not a verdict.
            </p>
          </div>

          <p className="md:hidden text-white/50 text-xs leading-relaxed mb-5">
            Declared interest matched to a contract award. Signal to investigate, not a verdict.
          </p>

          {/* stats — 2×2 grid with hairline dividers (aligned) */}
          <div className="grid grid-cols-2 gap-px bg-white/15 mt-2 md:mt-6 -mx-4 md:mx-0">
            {[
              { label: "Total alerts",       value: totalFlags.toString() },
              { label: "Active rule types",  value: activeTypes.toString() },
              { label: "Rules in pipeline",  value: Object.keys(FLAG_TYPE_META).length.toString() },
              { label: "Total flagged value",value: fmtAmount(totalProcValue.toString()) },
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

      <div className="max-w-5xl mx-auto px-4 md:px-10 py-6 md:py-8 space-y-6 md:space-y-8">

        {/* ── RULE TYPE CARDS ──────────────────────────────────────────── */}
        <section>
          <h2 className="text-xs font-black uppercase tracking-widest text-[#8891a6] mb-4">Detection rules</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {Object.entries(FLAG_TYPE_META).map(([key, meta]) => {
              const Icon = meta.icon;
              const count = byType[key]?.length ?? 0;
              const isActive = meta.status === "active";
              return (
                <div
                  key={key}
                  className={`rounded-xl border px-5 py-4 flex items-start gap-4 ${
                    isActive
                      ? "bg-white border-[#dde3ee]"
                      : "bg-[#f0f4fb] border-[#dde3ee] opacity-60"
                  }`}
                >
                  <div className="mt-0.5 p-2 rounded-lg bg-[#e7f0fc]">
                    <Icon size={16} className="text-[#0047b9]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-bold text-sm text-[#1c2333]">{meta.label}</span>
                      {isActive ? (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                          <CheckCircle2 size={9} />Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-[#8891a6] bg-[#f0f4fb] border border-[#dde3ee] rounded-full px-2 py-0.5">
                          <Clock size={9} />Planned
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5b6478]">{meta.description}</p>
                  </div>
                  {count > 0 && (
                    <div className="shrink-0 text-right">
                      <span className="text-2xl font-black tabular-nums text-[#1c2333]">{count}</span>
                      <p className="text-[10px] text-[#8891a6] uppercase tracking-wide">flags</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── PROCUREMENT FLAGS TABLE ───────────────────────────────────── */}
        <FlagsClient flags={flags} />

        {/* ── DATA PIPELINE STATUS ──────────────────────────────────────── */}
        <section>
          <h2 className="text-xs font-black uppercase tracking-widest text-[#8891a6] mb-4">Data pipeline</h2>
          <div className="bg-white rounded-xl border border-[#dde3ee] divide-y divide-[#eef1f7]">
            {[
              { label: "Parliament Register of Members' Interests", source: "pa.org.za", status: "live", detail: "Parsed via PDF ingestion" },
              { label: "National Treasury OCDS tender awards", source: "ocds-api.etenders.gov.za", status: "live", detail: "2023 – 2026, 6 964 awards" },
              { label: "Open Contracting Partnership bulk data", source: "data.open-contracting.org", status: "live", detail: "Annual JSONL.GZ archives" },
              { label: "CIPC company director bridge", source: "cipc.co.za", status: "planned", detail: "Links tender winner → directors" },
              { label: "OpenSanctions PEP / family graph", source: "opensanctions.org", status: "planned", detail: "Family & associate relationships" },
              { label: "Municipal awarded contract registers", source: "Various metros", status: "planned", detail: "MFMA quarterly registers" },
            ].map(({ label, source, status, detail }) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3">
                <Database size={12} className={`shrink-0 ${status === "live" ? "text-emerald-500" : "text-[#c5cad6]"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs md:text-sm font-medium text-[#1c2333] leading-snug">{label}</p>
                  <p className="text-[10px] md:text-xs text-[#8891a6] truncate">{source} · {detail}</p>
                </div>
                <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-wide rounded-full px-2.5 py-1 ${
                  status === "live"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-[#f0f4fb] text-[#8891a6] border border-[#dde3ee]"
                }`}>
                  {status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <p className="text-xs text-[#8891a6] text-center">
          Flags are auto-generated. All data sourced from public records. Last computed: {new Date().toLocaleDateString("en-ZA", { year: "numeric", month: "long", day: "numeric" })}.
        </p>
      </div>
    </div>
  );
}
