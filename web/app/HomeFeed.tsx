"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import {
  X, ArrowRight, ExternalLink, ShieldAlert, Share2, Check,
} from "lucide-react";
import { GlobalSearch } from "@/components/global-search";
import { useAuth } from "@/lib/auth-context";
import {
  cleanName, fmtAmount, fmtDate, fmtDateShort,
  partyAbbr, partyDotClass, partyChipClass, amountHeatColor, catMeta,
} from "@/lib/fmt";
import type { FeedFlag } from "./page";

// ── types ─────────────────────────────────────────────────────────────────────

type Props = {
  flags: FeedFlag[];
  totalFlagged: number;
  fetchError: boolean;
};

// ── HomeFeed ──────────────────────────────────────────────────────────────────

export function HomeFeed({ flags, totalFlagged, fetchError }: Props) {
  const [selected, setSelected] = useState<FeedFlag | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const handleSelect = useCallback((flag: FeedFlag) => {
    setSelected((prev) => (prev?.id === flag.id ? null : flag));
  }, []);

  const handleClose = useCallback(() => setSelected(null), []);

  // On mobile: scroll detail into view when a flag is selected
  useEffect(() => {
    if (!selected || !detailRef.current) return;
    const mq = window.matchMedia("(max-width: 767px)");
    if (mq.matches) {
      detailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected]);

  return (
    <div className="grid md:grid-cols-[1fr_300px] gap-6 items-start">

      {/* ── LEFT: FINDINGS LEDGER ── */}
      <div>
        {/* header row */}
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#D6D2C4]">
          <div className="flex items-center gap-2">
            <ShieldAlert size={12} className="text-[#8B1A1A]" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#6B6660]">
              Cross-reference flags
            </span>
            <span className="text-[10px] font-mono text-[#9A9490] ml-1">
              {totalFlagged} total
            </span>
          </div>
          <Link
            href="/flags"
            className="text-[11px] font-semibold text-[#6B6660] hover:text-[#1A3832] flex items-center gap-1 transition-colors"
          >
            All records <ArrowRight size={10} />
          </Link>
        </div>

        {/* error state */}
        {fetchError && (
          <div className="border border-[#D6D2C4] bg-white px-5 py-6 text-sm text-[#9A9490]">
            Could not load records. Please refresh the page.
          </div>
        )}

        {/* empty state */}
        {!fetchError && flags.length === 0 && (
          <div className="border border-[#D6D2C4] bg-white px-5 py-10 text-sm text-[#9A9490]">
            No cross-reference records are currently published.
          </div>
        )}

        {/* flag rows */}
        {flags.length > 0 && (
          <div className="border border-[#D6D2C4] bg-white divide-y divide-[#EAE6DC]">
            {flags.map((flag, i) => {
              const inp = flag.inputs ?? {};
              const name = cleanName(inp.mp_name);
              const abbr = partyAbbr(inp.mp_party);
              const dot = partyDotClass(abbr);
              const amount = fmtAmount(inp.tender_amount_zar);
              const heatColor = amountHeatColor(inp.tender_amount_zar);
              const isActive = selected?.id === flag.id;

              return (
                <button
                  key={flag.id}
                  onClick={() => handleSelect(flag)}
                  aria-pressed={isActive}
                  aria-label={`View cross-reference: ${name || "unknown"} and ${inp.tender_company ?? "unknown company"}, ${amount}`}
                  className={`w-full text-left flex items-center gap-4 px-5 py-4 transition-colors group border-l-2 ${
                    isActive
                      ? "bg-[#EEF4F2] border-l-[#1A3832]"
                      : "border-l-transparent hover:bg-[#F9F7F3]"
                  }`}
                >
                  {/* index */}
                  <span className="text-[11px] font-mono text-[#C4BEB5] w-4 shrink-0 text-right select-none">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {/* party dot */}
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden />
                  {/* names */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#1C1917] leading-tight truncate">
                      {name || "Unknown Member"}
                    </p>
                    <p className="text-xs font-semibold text-[#8B1A1A] truncate mt-0.5">
                      {inp.tender_company ?? "—"}
                    </p>
                    {inp.department && (
                      <p className="text-[11px] text-[#9A9490] truncate mt-0.5">
                        {inp.department}
                        {inp.award_date && (
                          <span className="ml-1.5 text-[#C4BEB5]">
                            · {fmtDateShort(inp.award_date)}
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  {/* amount + party */}
                  <div className="shrink-0 text-right">
                    <span className={`text-sm font-black tabular-nums ${heatColor}`}>
                      {amount}
                    </span>
                    {abbr && (
                      <p className="text-[10px] text-[#9A9490] font-semibold mt-0.5">{abbr}</p>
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

        <p className="text-[10px] text-[#9A9490] mt-3 leading-relaxed">
          Cross-reference generated from official public records. Not an allegation
          of wrongdoing. Source: Parliament Register of Members&apos; Interests &amp;
          National Treasury eTenders.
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

  const inp = flag.inputs ?? {};
  const name = cleanName(inp.mp_name);
  const abbr = partyAbbr(inp.mp_party);
  const amount = fmtAmount(inp.tender_amount_zar);
  const { label: catLabel, Icon: CatIcon, color: catColor } = catMeta(inp.disclosure_category);
  const pageUrl = `https://publikeye.org/flags/${flag.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = pageUrl;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="border border-[#D6D2C4] bg-white">
      {/* panel header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#D6D2C4] bg-[#F5F3EC]">
        <div className="flex items-center gap-2">
          <ShieldAlert size={11} className="text-[#8B1A1A]" />
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8B1A1A]">
            Cross-reference record
          </span>
        </div>
        <button
          onClick={onClose}
          aria-label="Close record panel"
          className="p-1 rounded text-[#9A9490] hover:text-[#1C1917] hover:bg-[#EAE6DC] transition-colors"
        >
          <X size={13} />
        </button>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* MP + company header */}
        <div>
          <p className="font-serif text-xl font-bold text-[#1C1917] leading-tight">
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
        <div className="border-t border-[#EAE6DC] pt-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#9A9490] mb-0.5">
            Tender value
          </p>
          <p className="text-3xl font-black tabular-nums text-[#1C1917] leading-none">
            {amount}
          </p>
        </div>

        {/* fact ledger */}
        <div className="border border-[#EAE6DC] divide-y divide-[#EAE6DC]">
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
          <div className="bg-[#F9F7F3] border border-[#EAE6DC] px-3 py-3">
            <p className="text-[9px] font-bold uppercase tracking-widest text-[#9A9490] mb-1.5">
              Auto-generated summary
            </p>
            <p className="text-xs text-[#4A4642] leading-relaxed">{flag.public_text}</p>
          </div>
        )}

        {/* actions */}
        <div className="flex items-center gap-2">
          <Link
            href={`/flags/${flag.id}`}
            className="inline-flex items-center gap-1.5 bg-[#1A3832] text-[#F5F3EC] px-3 py-2 text-xs font-bold tracking-wide hover:bg-[#142D27] transition-colors"
          >
            Full record <ExternalLink size={10} />
          </Link>
          <button
            onClick={handleCopy}
            aria-label={copied ? "Link copied" : "Copy link to this record"}
            className="inline-flex items-center gap-1.5 border border-[#D6D2C4] text-[#4A4642] px-3 py-2 text-xs font-semibold hover:bg-[#F9F7F3] transition-colors"
          >
            {copied ? <><Check size={10} /> Copied</> : <><Share2 size={10} /> Share</>}
          </button>
        </div>

        {/* legal notice */}
        <p className="text-[10px] text-[#9A9490] leading-relaxed border-l-2 border-[#D6D2C4] pl-3">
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
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#9A9490] mb-2">
          Search records
        </p>
        <GlobalSearch placeholder="MP name, company, keyword…" />
      </div>

      {/* contextual hint */}
      <p className="text-xs text-[#9A9490] border-l-2 border-[#D6D2C4] pl-3 leading-relaxed">
        Select any row in the feed to inspect the full cross-reference detail — awarding
        entity, declared interest type, match method, and a direct link to the source record.
      </p>

      {/* auth CTA */}
      {!loading && !user && (
        <div className="border border-[#D6D2C4] bg-white px-4 py-4">
          <p className="font-serif text-sm font-bold text-[#1C1917] mb-1">
            Get alerted when new connections appear
          </p>
          <p className="text-xs text-[#6B6660] mb-3 leading-relaxed">
            Create an account to track specific MPs or companies and receive
            notifications when new flags are published.
          </p>
          <div className="flex gap-2">
            <Link
              href="/signup"
              className="bg-[#1A3832] text-[#F5F3EC] px-4 py-2 text-xs font-bold tracking-wide hover:bg-[#142D27] transition-colors"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="border border-[#D6D2C4] text-[#1C1917] px-4 py-2 text-xs font-semibold hover:bg-[#F9F7F3] transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}

      {user && profile?.first_name && (
        <p className="text-xs text-[#9A9490]">Signed in as {profile.first_name}</p>
      )}
    </div>
  );
}

// ── FactRow ───────────────────────────────────────────────────────────────────

function FactRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-3 py-2.5">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#9A9490] shrink-0 w-28 pt-0.5">
        {label}
      </span>
      <span className="text-xs text-[#1C1917] text-right leading-snug">{value}</span>
    </div>
  );
}
