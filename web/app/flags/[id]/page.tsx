import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft, ShieldAlert, Building2, TrendingUp,
  Briefcase, Wallet, Gift, Plane, FileText, Home,
} from "lucide-react";
import { getFlag, cleanName, fmtAmount } from "@/lib/get-flag";
import { ShareButton } from "./ShareButton";

export const dynamic = "force-dynamic";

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
    ? `${name} × ${company} — ${amount} | PublikEye`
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
      card: "summary_large_image",
      title,
      description,
    },
  };
}

// ── helpers ───────────────────────────────────────────────────────────────────

function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-ZA", {
    year: "numeric", month: "long", day: "numeric",
  });
}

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
  const partyChip = abbr ? (PARTY_COLOR[abbr] ?? "bg-slate-100 text-slate-700 border-slate-200") : null;
  const { label: catLabel, Icon: CatIcon, color: catColor } = catMeta(inputs.disclosure_category);
  const amount = fmtAmount(inputs.tender_amount_zar);
  const pageUrl = `https://publikeye.org/flags/${id}`;

  return (
    <div className="min-h-screen bg-[#F4F2ED]">

      {/* ── header ── */}
      <div className="bg-[#0d0d0d] text-white px-6 py-8 md:px-10">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/flags"
            className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-300 mb-6 transition-colors tracking-wide"
          >
            <ArrowLeft size={11} /> ALERTS &amp; FLAGS
          </Link>

          {/* flag type label */}
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert size={12} className="text-red-500" />
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-500">
              Procurement Relationship
            </span>
          </div>

          {/* names */}
          <h1 className="text-3xl md:text-4xl font-black tracking-tight leading-tight text-white mb-1">
            {name || "Unknown Member"}
          </h1>
          <p className="text-xl md:text-2xl font-black tracking-tight text-red-500 mb-6">
            {inputs.tender_company ?? "Unknown Company"}
          </p>

          {/* amount */}
          <div className="border-t border-white/10 pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 mb-1">
              Tender value
            </p>
            <p className="text-5xl md:text-6xl font-black tabular-nums text-white leading-none">
              {amount}
            </p>
            {inputs.department && (
              <p className="text-sm text-stone-400 mt-2 leading-snug">
                awarded by {inputs.department}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── body ── */}
      <div className="max-w-2xl mx-auto px-6 md:px-10 py-8 space-y-4">

        {/* fact ledger */}
        <div className="bg-white border border-stone-200 divide-y divide-stone-100">
          <Row label="Member of Parliament">
            <span className="font-semibold text-slate-900">{name || "—"}</span>
            {abbr && partyChip && (
              <span className={`ml-2 border rounded-sm px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${partyChip}`}>
                {abbr}
              </span>
            )}
          </Row>
          <Row label="Political party">{inputs.mp_party ?? "—"}</Row>
          <Row label="Company">
            <span className="font-semibold text-slate-900">{inputs.tender_company ?? "—"}</span>
          </Row>
          <Row label="Tender reference">{inputs.tender_title ?? "—"}</Row>
          <Row label="Awarding entity">{inputs.department ?? "—"}</Row>
          <Row label="Award date">{fmtDate(inputs.award_date)}</Row>
          <Row label="Amount awarded">
            <span className="font-black tabular-nums text-slate-900 text-base">{amount}</span>
          </Row>
          <Row label="Declared interest type">
            <span className={`inline-flex items-center gap-1.5 font-semibold text-sm ${catColor}`}>
              <CatIcon size={12} /> {catLabel}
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
          <div className="bg-white border border-stone-200 px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">
              Auto-generated summary
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{flag.public_text}</p>
          </div>
        )}

        {/* actions */}
        <div className="flex items-center gap-3 pt-1">
          <ShareButton url={pageUrl} />
          <Link
            href="/disclosures"
            className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50 transition-colors"
          >
            All disclosures
          </Link>
          <Link
            href="/tenders"
            className="inline-flex items-center gap-1.5 border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-stone-50 transition-colors"
          >
            Tender database
          </Link>
        </div>

        {/* legal disclaimer */}
        <div className="border-l-2 border-amber-400 bg-amber-50 px-5 py-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-700 mb-1.5">
            Important notice
          </p>
          <p className="text-xs text-amber-800 leading-relaxed">
            This flag is auto-generated by cross-referencing official public records and does
            not constitute a finding of wrongdoing, corruption, or any breach of law. A declared
            interest in a company that received a government tender may have a lawful explanation.
            Source data: Parliament Register of Members&apos; Interests and the National Treasury
            eTenders database. Statistical observations are not allegations.
          </p>
        </div>

        <p className="text-[10px] text-stone-400 font-mono">
          Flag ID: {id}
        </p>
      </div>
    </div>
  );
}

// ── Row ───────────────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400 shrink-0 w-44 pt-0.5">
        {label}
      </span>
      <span className="text-sm text-slate-800 text-right">{children}</span>
    </div>
  );
}
