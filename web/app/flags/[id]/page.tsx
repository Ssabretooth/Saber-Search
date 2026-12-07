import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getFlag } from "@/lib/get-flag";
import { cleanName, fmtAmount, fmtDate, partyAbbr, partyChipClass, catMeta } from "@/lib/fmt";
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
  const partyChip = partyChipClass(abbr);
  const { label: catLabel, Icon: CatIcon, color: catColor } = catMeta(inputs.disclosure_category);
  const amount = fmtAmount(inputs.tender_amount_zar);
  const pageUrl = `https://publikeye.org/flags/${id}`;

  return (
    <div className="min-h-screen bg-[#f6f8fc]">

      {/* ── header ── */}
      <div className="bg-[#0d0d0d] text-white px-6 py-8 md:px-10">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/flags"
            className="inline-flex items-center gap-1.5 text-xs text-[#7799cc] hover:text-white mb-6 transition-colors tracking-wide"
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
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7799cc] mb-1">
              Tender value
            </p>
            <p className="text-5xl md:text-6xl font-black tabular-nums text-white leading-none">
              {amount}
            </p>
            {inputs.department && (
              <p className="text-sm text-[#aabbee] mt-2 leading-snug">
                awarded by {inputs.department}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── body ── */}
      <div className="max-w-2xl mx-auto px-6 md:px-10 py-8 space-y-4">

        {/* fact ledger */}
        <div className="bg-white border border-[#dde3ee] rounded-xl divide-y divide-[#eef1f7]">
          <Row label="Member of Parliament">
            <span className="font-semibold text-[#1c2333]">{name || "—"}</span>
            {abbr && partyChip && (
              <span className={`ml-2 border rounded-sm px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${partyChip}`}>
                {abbr}
              </span>
            )}
          </Row>
          <Row label="Political party">{inputs.mp_party ?? "—"}</Row>
          <Row label="Company">
            <span className="font-semibold text-[#1c2333]">{inputs.tender_company ?? "—"}</span>
          </Row>
          <Row label="Tender reference">{inputs.tender_title ?? "—"}</Row>
          <Row label="Awarding entity">{inputs.department ?? "—"}</Row>
          <Row label="Award date">{fmtDate(inputs.award_date)}</Row>
          <Row label="Amount awarded">
            <span className="font-black tabular-nums text-[#1c2333] text-base">{amount}</span>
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

        {/* timeline */}
        {(inputs.register_year || inputs.award_date) && (
          <FlagTimeline
            registerYear={inputs.register_year as number | null | undefined}
            awardDate={inputs.award_date as string | null | undefined}
          />
        )}

        {/* narrative */}
        {flag.public_text && (
          <div className="bg-white border border-[#dde3ee] rounded-xl px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#8891a6] mb-2">
              Auto-generated summary
            </p>
            <p className="text-sm text-[#5b6478] leading-relaxed">{flag.public_text}</p>
          </div>
        )}

        {/* actions */}
        <div className="flex items-center gap-3 pt-1">
          <ShareButton url={pageUrl} />
          <Link
            href="/disclosures"
            className="inline-flex items-center gap-1.5 border border-[#dde3ee] bg-white rounded-full px-4 py-1.5 text-xs font-semibold text-[#1c2333] hover:border-[#0047b9] hover:text-[#0047b9] transition-colors"
          >
            All disclosures
          </Link>
          <Link
            href="/tenders"
            className="inline-flex items-center gap-1.5 border border-[#dde3ee] bg-white rounded-full px-4 py-1.5 text-xs font-semibold text-[#1c2333] hover:border-[#0047b9] hover:text-[#0047b9] transition-colors"
          >
            Tender database
          </Link>
        </div>

        {/* legal disclaimer */}
        <div className="border-l-2 border-[#93c5fd] bg-[#e7f0fc] rounded-xl px-5 py-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#0047b9] mb-1.5">
            Important notice
          </p>
          <p className="text-xs text-[#374151] leading-relaxed">
            This flag is auto-generated by cross-referencing official public records and does
            not constitute a finding of wrongdoing, corruption, or any breach of law. A declared
            interest in a company that received a government tender may have a lawful explanation.
            Source data: Parliament Register of Members&apos; Interests and the National Treasury
            eTenders database. Statistical observations are not allegations.
          </p>
        </div>

        <p className="text-[10px] text-[#8891a6] font-mono">
          Flag ID: {id}
        </p>
      </div>
    </div>
  );
}

// ── FlagTimeline ──────────────────────────────────────────────────────────────

function FlagTimeline({
  registerYear,
  awardDate,
}: {
  registerYear?: number | null;
  awardDate?: string | null;
}) {
  const awardYear = awardDate ? parseInt(awardDate.slice(0, 4), 10) : null;
  const disclosedFirst =
    registerYear && awardYear ? registerYear <= awardYear : null;

  const nodes: { label: string; sub: string; side: "left" | "right" }[] = [
    registerYear
      ? {
          label: "Declared in register",
          sub: `${registerYear} Register of Members' Interests`,
          side: "left",
        }
      : { label: "Declaration date", sub: "Year not yet recorded", side: "left" },
    awardDate
      ? {
          label: "Tender awarded",
          sub: fmtDate(awardDate),
          side: "right",
        }
      : { label: "Award date", sub: "Not recorded", side: "right" },
  ];

  return (
    <div className="bg-white border border-[#dde3ee] rounded-xl px-5 py-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-[#8891a6] mb-4">
        Timeline
      </p>

      <div className="relative flex items-start gap-0">
        {/* left node */}
        <div className="flex-1 text-left pr-4">
          <div className="inline-flex items-center gap-1.5 mb-1">
            <span className="w-2 h-2 rounded-full bg-[#0047b9] shrink-0" />
            <span className="text-xs font-semibold text-[#1c2333]">{nodes[0].label}</span>
          </div>
          <p className="text-[11px] text-[#5b6478] pl-3.5">{nodes[0].sub}</p>
        </div>

        {/* connector */}
        <div className="flex flex-col items-center pt-1 shrink-0 w-16">
          <div className="w-full h-px bg-[#dde3ee] mt-1" />
          {disclosedFirst !== null && (
            <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#8891a6]">
              {disclosedFirst ? "→ then" : "← after"}
            </span>
          )}
        </div>

        {/* right node */}
        <div className="flex-1 text-right pl-4">
          <div className="inline-flex items-center gap-1.5 mb-1 justify-end">
            <span className="text-xs font-semibold text-[#1c2333]">{nodes[1].label}</span>
            <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
          </div>
          <p className="text-[11px] text-[#5b6478] pr-0">{nodes[1].sub}</p>
        </div>
      </div>

      {disclosedFirst !== null && (
        <p className="mt-3 text-[11px] text-[#5b6478] leading-relaxed border-t border-[#eef1f7] pt-3">
          {disclosedFirst
            ? "The interest was declared before the tender was awarded — consistent with the obligation to disclose existing relationships."
            : "The tender was awarded before this register period. The declaration may cover a pre-existing relationship."}
        </p>
      )}
    </div>
  );
}

// ── Row ───────────────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8891a6] shrink-0 w-44 pt-0.5">
        {label}
      </span>
      <span className="text-sm text-[#1c2333] text-right">{children}</span>
    </div>
  );
}
