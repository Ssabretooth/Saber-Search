import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft, ShieldAlert, Building2, TrendingUp,
  Briefcase, Wallet, Gift, Plane, FileText, Home,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { ShareButton } from "./ShareButton";

export const dynamic = "force-dynamic";

// ── types ────────────────────────────────────────────────────────────────────

type FlagInputs = {
  mp_name?: string | null;
  mp_party?: string | null;
  tender_id?: string | null;
  award_date?: string | null;
  department?: string | null;
  match_reason?: string | null;
  tender_title?: string | null;
  disclosure_id?: string | null;
  tender_company?: string | null;
  tender_amount_zar?: string | null;
  disclosure_category?: string | null;
  disclosure_counterparty?: string | null;
};

type Flag = {
  id: string;
  flag_type: string;
  public_text: string | null;
  rule_id: string | null;
  subject_id: string | null;
  inputs: FlagInputs | null;
  computed_value: number | null;
  reviewed_at: string | null;
};

// ── data fetcher (cached per request to avoid double-fetch for metadata) ─────

const getFlag = cache(async (id: string): Promise<Flag | null> => {
  // Validate UUID before hitting DB
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("v_flags_public")
    .select("id, flag_type, public_text, rule_id, subject_id, inputs, computed_value, reviewed_at")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data as Flag;
});

// ── metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;
  const flag = await getFlag(id);
  if (!flag) return { title: "Flag not found — PublikEye" };

  const inputs = flag.inputs ?? {};
  const name = cleanName(inputs.mp_name);
  const company = inputs.tender_company ?? "unknown company";
  const amount = fmtAmount(inputs.tender_amount_zar);
  const dept = inputs.department ?? "";

  const title = name
    ? `${name} × ${company} — R${amount} | PublikEye`
    : `${company} tender flag — ${amount} | PublikEye`;

  const description = flag.public_text ??
    `Procurement relationship flag: ${company} was awarded ${amount}${dept ? ` by ${dept}` : ""}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://publikeye.org/flags/${id}`,
      siteName: "PublikEye",
      type: "article",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

// ── helpers ───────────────────────────────────────────────────────────────────

function fmtAmount(zar: string | null | undefined): string {
  if (!zar) return "—";
  const n = parseFloat(zar);
  if (isNaN(n)) return "—";
  if (n >= 1e9) return `R${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `R${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `R${(n / 1e3).toFixed(0)}K`;
  return `R${n.toLocaleString("en-ZA")}`;
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-ZA", {
    year: "numeric", month: "long", day: "numeric",
  });
}

function cleanName(raw: string | null | undefined): string {
  if (!raw) return "";
  // "Surname, Mr. Firstname" → "Firstname Surname"
  const parts = raw.split(",");
  if (parts.length >= 2) {
    const surname = parts[0].trim();
    const rest = parts.slice(1).join(",").trim().replace(/^(Mr|Ms|Mrs|Dr|Prof|Adv)\.?\s*/i, "");
    return `${rest} ${surname}`.trim();
  }
  return raw;
}

function partyAbbr(party: string | null | undefined): string {
  if (!party) return null as unknown as string;
  const u = party.toUpperCase();
  if (/\bANC\b/.test(u)) return "ANC";
  if (u.includes("DEMOCRATIC ALLIANCE") || /\bDA\b/.test(u)) return "DA";
  if (/\bEFF\b/.test(u)) return "EFF";
  if (/\bMK\b/.test(u) || u.includes("UMKHONTO")) return "MK";
  if (/\bIFP\b/.test(u)) return "IFP";
  if (u.includes("ACTIONSA")) return "ActionSA";
  if (u.includes("PATRIOTIC ALLIANCE")) return "PA";
  if (/\bACDP\b/.test(u)) return "ACDP";
  return party;
}

const PARTY_COLOR: Record<string, string> = {
  ANC:      "bg-green-100 text-green-800 border-green-200",
  DA:       "bg-blue-100 text-blue-800 border-blue-200",
  EFF:      "bg-red-100 text-red-800 border-red-200",
  MK:       "bg-purple-100 text-purple-800 border-purple-200",
  IFP:      "bg-orange-100 text-orange-800 border-orange-200",
  ActionSA: "bg-sky-100 text-sky-800 border-sky-200",
  PA:       "bg-rose-100 text-rose-800 border-rose-200",
  ACDP:     "bg-indigo-100 text-indigo-800 border-indigo-200",
};

const CAT_META: Record<string, { label: string; Icon: typeof FileText; color: string }> = {
  shareholding:     { label: "Shares & Investments", Icon: TrendingUp, color: "text-indigo-600" },
  directorship:     { label: "Directorship",         Icon: Building2,  color: "text-blue-600"   },
  consultancy:      { label: "Consultancy",           Icon: Briefcase,  color: "text-cyan-600"   },
  paid_employment:  { label: "Employment",            Icon: Wallet,     color: "text-emerald-600"},
  gift_hospitality: { label: "Gift / Hospitality",   Icon: Gift,       color: "text-amber-600"  },
  foreign_travel:   { label: "Foreign Travel",        Icon: Plane,      color: "text-sky-600"    },
  land_property:    { label: "Land & Property",       Icon: Home,       color: "text-stone-600"  },
  other:            { label: "Other Interest",        Icon: FileText,   color: "text-slate-500"  },
};

function catMeta(cat: string | null | undefined) {
  return CAT_META[cat ?? ""] ?? CAT_META.other;
}

// ── page ─────────────────────────────────────────────────────────────────────

export default async function FlagDetailPage(
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const flag = await getFlag(id);
  if (!flag) notFound();

  const inputs = flag.inputs ?? {};
  const name = cleanName(inputs.mp_name);
  const abbr = partyAbbr(inputs.mp_party);
  const partyChip = PARTY_COLOR[abbr] ?? "bg-slate-100 text-slate-700 border-slate-200";
  const { label: catLabel, Icon: CatIcon, color: catColor } = catMeta(inputs.disclosure_category);
  const amount = fmtAmount(inputs.tender_amount_zar);
  const pageUrl = `https://publikeye.org/flags/${id}`;

  return (
    <div className="min-h-screen bg-[#F4F2ED]">

      {/* ── header ── */}
      <div className="bg-[#111827] text-white px-6 py-8 md:px-10">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/flags"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 mb-5 transition-colors"
          >
            <ArrowLeft size={12} /> Alerts &amp; Flags
          </Link>

          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert size={13} className="text-red-400" />
            <span className="text-xs font-semibold uppercase tracking-widest text-red-400">
              Procurement Relationship
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight text-white mb-4">
            {name || "Unknown MP"} ×{" "}
            <span className="text-red-400">
              {inputs.tender_company ?? "Unknown Company"}
            </span>
          </h1>

          {/* amount hero */}
          <div className="text-5xl font-black tabular-nums text-white mb-1">
            {amount}
          </div>
          <p className="text-sm text-slate-400">
            awarded by {inputs.department ?? "—"}
          </p>
        </div>
      </div>

      {/* ── body ── */}
      <div className="max-w-2xl mx-auto px-6 md:px-10 py-8 space-y-5">

        {/* fact grid */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm divide-y divide-stone-100">
          <Row label="Member of Parliament">
            <span className="font-semibold text-slate-900">{name || "—"}</span>
            {abbr && (
              <span className={`ml-2 rounded-full border px-2 py-0.5 text-[11px] font-bold ${partyChip}`}>
                {abbr}
              </span>
            )}
          </Row>
          <Row label="Party">{inputs.mp_party ?? "—"}</Row>
          <Row label="Company">
            <span className="font-semibold text-slate-900">
              {inputs.tender_company ?? "—"}
            </span>
          </Row>
          <Row label="Tender title">{inputs.tender_title ?? "—"}</Row>
          <Row label="Department / Entity">{inputs.department ?? "—"}</Row>
          <Row label="Tender award date">{fmtDate(inputs.award_date)}</Row>
          <Row label="Amount awarded">
            <span className="font-black tabular-nums text-slate-900">{amount}</span>
          </Row>
          <Row label="Disclosed interest type">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${catColor}`}>
              <CatIcon size={13} /> {catLabel}
            </span>
          </Row>
          <Row label="Declared counterparty">
            {inputs.disclosure_counterparty ?? "—"}
          </Row>
          <Row label="Match method">
            <span className="capitalize">{inputs.match_reason ?? "—"}</span>
          </Row>
        </div>

        {/* narrative */}
        {flag.public_text && (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">
              Summary
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{flag.public_text}</p>
          </div>
        )}

        {/* share */}
        <div className="flex items-center gap-3">
          <ShareButton url={pageUrl} />
          {flag.subject_id && (
            <Link
              href={`/disclosures`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50 transition-colors"
            >
              View all disclosures
            </Link>
          )}
        </div>

        {/* legal disclaimer */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 mb-1">
            Important notice
          </p>
          <p className="text-xs text-amber-800 leading-relaxed">
            This flag is auto-generated by cross-referencing public records and does not constitute
            a finding of wrongdoing, corruption, or any breach of law. A declared interest in a
            company that received a government tender may have a lawful explanation. This information
            is sourced from the Parliament Register of Members&apos; Interests and the National
            Treasury eTenders database — both official public records. Statistical observations are
            not allegations.
          </p>
        </div>

        <p className="text-[11px] text-slate-400 text-center">
          Flag ID: {id} · Source: Parliament Register of Members&apos; Interests &amp; National Treasury OCDS
        </p>
      </div>
    </div>
  );
}

// ── Row component ─────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3">
      <span className="text-xs font-medium text-slate-400 shrink-0 w-40">{label}</span>
      <span className="text-sm text-slate-700 text-right">{children}</span>
    </div>
  );
}
