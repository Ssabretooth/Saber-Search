"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import {
  X, ArrowRight, ExternalLink, ShieldAlert, Share2, Check, AlertCircle,
} from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { useAuth } from "@/lib/auth-context";
import {
  cleanName, fmtAmount, fmtDate, fmtDateShort,
  partyAbbr, partyDotClass, partyChipClass, catMeta,
} from "@/lib/fmt";
import type { FeedFlag } from "@/lib/types/flags";

// ── types ─────────────────────────────────────────────────────────────────────

type Props = {
  flags: FeedFlag[];
  totalFlagged: number;
  fetchError: boolean;
};

// ── heat text colour — palette-consistent, no Tailwind amountHeatColor ────────

function heatTextClass(zar: string | null | undefined): string {
  const n = parseFloat(zar ?? "0") || 0;
  if (n >= 1_000_000_000) return "text-[#9B1C1C]";
  if (n >= 100_000_000)   return "text-[#92400E]";
  if (n >= 10_000_000)    return "text-[#78350F]";
  return "text-[#1c2333]";
}

// ── HomeFeed ──────────────────────────────────────────────────────────────────

export function HomeFeed({ flags, totalFlagged, fetchError }: Props) {
  const [selected, setSelected] = useState<FeedFlag | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const handleSelect = useCallback((flag: FeedFlag) => {
    setSelected((prev) => (prev?.id === flag.id ? null : flag));
  }, []);

  const handleClose = useCallback(() => setSelected(null), []);

  // On mobile: scroll detail into view when a flag is selected (mount only)
  useEffect(() => {
    if (!selected || !detailRef.current) return;
    if (window.matchMedia("(max-width: 767px)").matches) {
      detailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected]);

  return (
    <div className="grid md:grid-cols-[1fr_300px] gap-6 items-start">

      {/* ── LEFT: FINDINGS LEDGER ── */}
      <div>

        {/* header row */}
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#dde3ee]">
          <div className="flex items-center gap-2">
            <ShieldAlert size={12} className="text-[#8B1A1A]" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5b6478]">
              Cross-reference flags
            </span>
            {totalFlagged > 0 && (
              <span className="text-[10px] font-mono text-[#8891a6] ml-1">
                {totalFlagged} total
              </span>
            )}
          </div>
          <Link
            href="/flags"
            className="text-[11px] font-semibold text-[#5b6478] hover:text-[#0047b9] flex items-center gap-1 transition-colors"
          >
            All records <ArrowRight size={10} />
          </Link>
        </div>

        {/* error state — shown exclusively, not alongside data */}
        {fetchError ? (
          <div className="border border-[#dde3ee] bg-white px-5 py-6 flex items-center gap-3 text-sm text-[#8891a6]">
            <AlertCircle size={14} className="shrink-0 text-[#c5cad6]" />
            Could not load records. Please refresh the page.
          </div>
        ) : flags.length === 0 ? (
          <div className="border border-[#dde3ee] bg-white px-5 py-10 text-sm text-[#8891a6]">
            No cross-reference records are currently published.
          </div>
        ) : (
          <div className="border border-[#dde3ee] bg-white rounded-xl overflow-hidden divide-y divide-[#eef1f7]">
            {flags.map((flag, i) => {
              const inp = flag.inputs ?? {};
              const name   = cleanName(inp.mp_name);
              const abbr   = partyAbbr(inp.mp_party);
              const dot    = partyDotClass(abbr);
              const amount = fmtAmount(inp.tender_amount_zar);
              const heat   = heatTextClass(inp.tender_amount_zar);
              const isActive = selected?.id === flag.id;

              return (
                <button
                  key={flag.id}
                  onClick={() => handleSelect(flag)}
                  aria-pressed={isActive}
                  aria-label={`View cross-reference: ${name || "unknown"} and ${inp.tender_company ?? "unknown company"}, ${amount}`}
                  className={`w-full text-left flex items-center gap-4 px-5 py-4 transition-colors border-l-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0047b9] focus-visible:ring-inset ${
                    isActive
                      ? "bg-[#e7f0fc] border-l-[#0047b9]"
                      : "border-l-transparent hover:border-l-[#0047b9] hover:bg-[#e7f0fc]"
                  }`}
                >
                  {/* index — large serif, light weight, recedes but anchors */}
                  <span className="font-serif font-light text-[22px] leading-none text-[#dde3ee] w-7 shrink-0 text-right select-none tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {/* party dot */}
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden />
                  {/* names */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#1c2333] leading-tight truncate">
                      {name || "Unknown Member"}
                    </p>
                    <p className="text-xs font-semibold text-[#8B1A1A] truncate mt-0.5">
                      {inp.tender_company ?? "—"}
                    </p>
                    {inp.department && (
                      <p className="text-[11px] text-[#8891a6] truncate mt-0.5">
                        {inp.department}
                        {inp.award_date && (
                          <span className="ml-1.5 text-[#c5cad6]">
                            · {fmtDateShort(inp.award_date)}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  {/* amount + party */}
                  <div className="shrink-0 text-right">
                    <span className={`text-sm font-black font-mono tabular-nums ${heat}`}>
                      {amount}
                    </span>
                    {abbr && (
                      <p className="text-[10px] text-[#8891a6] font-semibold mt-0.5">{abbr}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Mobile: detail panel renders below feed */}
        {selected && (
          <div ref={detailRef} className="mt-5 md:hidden">
            <FlagDetailPanel flag={selected} onClose={handleClose} />
          </div>
        )}

        <p className="text-[10px] text-[#8891a6] mt-3 leading-relaxed">
          Cross-referenced from official public records. Not an allegation of wrongdoing.
          Source: Parliament Register of Members&apos; Interests &amp; National Treasury eTenders.
        </p>
      </div>

      {/* ── RIGHT: DETAIL PANEL (desktop only) ── */}
      <div className="hidden md:block">
        {selected ? (
          <FlagDetailPanel flag={selected} onClose={handleClose} />
        ) : (
          <DefaultPanel />
        )}
      </div>

    </div>
  );
}

// ── FlagDetailPanel ───────────────────────────────────────────────────────────

function FlagDetailPanel({ flag, onClose }: { flag: FeedFlag; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const inp = flag.inputs ?? {};
  const name = cleanName(inp.mp_name);
  const abbr = partyAbbr(inp.mp_party);
  const amount = fmtAmount(inp.tender_amount_zar);
  const { label: catLabel, Icon: CatIcon, color: catColor } = catMeta(inp.disclosure_category);
  const pageUrl = `https://publikeye.org/flags/${flag.id}`;

  const handleCopy = async () => {
    let success = false;
    try {
      await navigator.clipboard.writeText(pageUrl);
      success = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = pageUrl;
        ta.style.cssText = "position:fixed;opacity:0;top:0;left:0;";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        success = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        success = false;
      }
    }
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopyFailed(true);
      setTimeout(() => setCopyFailed(false), 3000);
    }
  };

  return (
    <div
      className="border border-[#dde3ee] bg-white rounded-xl overflow-hidden"
      style={{ animation: "slideInPanel 180ms cubic-bezier(0.25,0,0,1) both" }}
    >

      {/* panel header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#dde3ee] bg-[#f0f4fb]">
        <div className="flex items-center gap-2">
          <ShieldAlert size={11} className="text-[#8B1A1A]" />
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8B1A1A]">
            Cross-reference record
          </span>
        </div>
        <button
          onClick={onClose}
          aria-label="Close record panel"
          title="Close"
          className="p-1 rounded text-[#8891a6] hover:text-[#1c2333] hover:bg-[#eef1f7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0047b9]"
        >
          <X size={13} />
        </button>
      </div>

      <div className="px-4 py-4 space-y-4">

        {/* MP + company header */}
        <div>
          <p className="font-serif text-xl font-bold text-[#1c2333] leading-tight">
            {name || "Unknown Member"}
          </p>
          <p className="text-sm font-bold text-[#8B1A1A] mt-1">
            {inp.tender_company ?? "—"}
          </p>
          {abbr && (
            <span className={`mt-2 inline-flex border text-[10px] font-bold tracking-wide px-1.5 py-0.5 ${partyChipClass(abbr)}`}>
              {abbr}
            </span>
          )}
        </div>

        {/* amount */}
        <div className="border-t border-[#eef1f7] pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#8891a6] mb-0.5">
            Tender value
          </p>
          <p className="text-3xl font-black tabular-nums text-[#1c2333] leading-none">
            {amount}
          </p>
        </div>

        {/* fact ledger */}
        <div className="border border-[#eef1f7] divide-y divide-[#eef1f7]">
          {inp.department && (
            <FactRow label="Awarding entity" value={inp.department} />
          )}
          {inp.award_date && (
            <FactRow label="Award date" value={fmtDate(inp.award_date)} />
          )}
          <FactRow
            label="Declared interest"
            value={
              <span className={`flex items-center gap-1 ${catColor}`}>
                <CatIcon size={10} /> {catLabel}
              </span>
            }
          />
          {inp.disclosure_counterparty && (
            <FactRow label="Declared counterparty" value={inp.disclosure_counterparty} />
          )}
          {inp.match_reason && (
            <FactRow
              label="Match method"
              value={<span className="capitalize">{inp.match_reason.replace(/_/g, " ")}</span>}
            />
          )}
        </div>

        {/* summary text */}
        {flag.public_text && (
          <div className="bg-[#f8faff] border border-[#eef1f7] px-3 py-3">
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#8891a6] mb-1.5">
              Auto-generated summary
            </p>
            <p className="text-xs text-[#374151] leading-relaxed">{flag.public_text}</p>
          </div>
        )}

        {/* actions */}
        <div className="flex items-center gap-2">
          <Link
            href={`/flags/${flag.id}`}
            className="inline-flex items-center gap-1.5 bg-[#0047b9] text-[#f0f4fb] px-4 py-2 text-xs font-bold tracking-wide rounded-full hover:bg-[#003494] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0047b9] focus-visible:ring-offset-1"
          >
            Full record <ExternalLink size={10} />
          </Link>
          <button
            onClick={handleCopy}
            aria-label={copied ? "Link copied" : copyFailed ? "Copy failed" : "Copy link to this record"}
            className={`inline-flex items-center gap-1.5 border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0047b9] focus-visible:ring-offset-1 ${
              copyFailed
                ? "border-[#E8C8C8] text-[#8B1A1A] bg-[#FEF9F9]"
                : "border-[#dde3ee] text-[#374151] hover:bg-[#f8faff]"
            }`}
          >
            {copied ? (
              <><Check size={10} /> Copied</>
            ) : copyFailed ? (
              <><AlertCircle size={10} /> Failed</>
            ) : (
              <><Share2 size={10} /> Share</>
            )}
          </button>
        </div>

        {/* legal notice */}
        <p className="text-[10px] text-[#8891a6] leading-relaxed border-l-2 border-[#dde3ee] pl-3">
          Auto-generated by cross-referencing official public records. This is not an
          allegation of wrongdoing or corruption. A declared interest in a company that
          received a government contract may have a lawful explanation.
        </p>
      </div>
    </div>
  );
}

// ── DefaultPanel ──────────────────────────────────────────────────────────────

function DefaultPanel() {
  const { user, profile, loading } = useAuth();

  return (
    <div className="space-y-5">

      {/* search prompt */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#8891a6] mb-2">
          Search records
        </p>
        <GlobalSearch placeholder="MP name, company, keyword…" />
      </div>

      {/* contextual hint */}
      <p className="text-xs text-[#8891a6] border-l-2 border-[#dde3ee] pl-3 leading-relaxed">
        Select any row to inspect the full cross-reference — awarding entity, declared
        interest type, match method, and a direct link to the source record.
      </p>

      {/* auth CTA — only shown to signed-out users */}
      {!loading && !user && (
        <div className="border border-[#dde3ee] bg-white px-4 py-4">
          <p className="font-serif text-sm font-bold text-[#1c2333] mb-1">
            Follow specific MPs and companies
          </p>
          <p className="text-xs text-[#5b6478] mb-3 leading-relaxed">
            Create a free account to save searches and receive updates when new
            declared connections are published.
          </p>
          <div className="flex gap-2">
            <Link
              href="/signup"
              className="bg-[#0047b9] text-[#f0f4fb] px-4 py-2 text-xs font-bold tracking-wide hover:bg-[#003494] transition-colors"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="border border-[#dde3ee] text-[#1c2333] px-4 py-2 text-xs font-semibold hover:bg-[#f8faff] transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}

      {user && profile?.first_name && (
        <p className="text-xs text-[#8891a6]">Signed in as {profile.first_name}</p>
      )}
    </div>
  );
}

// ── FactRow ───────────────────────────────────────────────────────────────────

function FactRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-3 py-2.5">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8891a6] shrink-0 w-28 pt-0.5">
        {label}
      </span>
      <span className="text-xs text-[#1c2333] text-right leading-snug">{value}</span>
    </div>
  );
}
