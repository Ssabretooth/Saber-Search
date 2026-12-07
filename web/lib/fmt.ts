/**
 * Shared formatting + domain-constant utilities.
 * Safe to import in both RSC and client components — no React, no browser APIs.
 */

import {
  TrendingUp, Building2, Briefcase, Wallet,
  Gift, Plane, FileText, Home,
} from "lucide-react";

// ── currency ──────────────────────────────────────────────────────────────────

export function fmtAmount(zar: string | number | null | undefined): string {
  if (zar === null || zar === undefined || zar === "") return "—";
  const n = typeof zar === "number" ? zar : parseFloat(zar);
  if (isNaN(n)) return "—";
  if (n >= 1e9) return `R${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `R${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `R${(n / 1e3).toFixed(0)}K`;
  return `R${n.toLocaleString("en-ZA")}`;
}

// ── dates ─────────────────────────────────────────────────────────────────────

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-ZA", {
    year: "numeric", month: "long", day: "numeric",
  });
}

export function fmtDateShort(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-ZA", {
    year: "numeric", month: "short",
  });
}

// ── party ─────────────────────────────────────────────────────────────────────

export function partyAbbr(party: string | null | undefined): string | null {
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

export const PARTY_CHIP: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  ANC:      { bg: "bg-green-100",  text: "text-green-800",  dot: "bg-green-500",  border: "border-green-200"  },
  DA:       { bg: "bg-blue-100",   text: "text-blue-800",   dot: "bg-blue-500",   border: "border-blue-200"   },
  EFF:      { bg: "bg-red-100",    text: "text-red-800",    dot: "bg-red-500",    border: "border-red-200"    },
  MK:       { bg: "bg-purple-100", text: "text-purple-800", dot: "bg-purple-500", border: "border-purple-200" },
  IFP:      { bg: "bg-orange-100", text: "text-orange-800", dot: "bg-orange-500", border: "border-orange-200" },
  ActionSA: { bg: "bg-sky-100",    text: "text-sky-800",    dot: "bg-sky-500",    border: "border-sky-200"    },
  PA:       { bg: "bg-rose-100",   text: "text-rose-800",   dot: "bg-rose-500",   border: "border-rose-200"   },
  ACDP:     { bg: "bg-indigo-100", text: "text-indigo-800", dot: "bg-indigo-500", border: "border-indigo-200" },
};

export function partyChipClass(abbr: string | null): string {
  if (!abbr || !PARTY_CHIP[abbr]) return "bg-stone-100 text-stone-700 border-stone-200";
  const c = PARTY_CHIP[abbr];
  return `${c.bg} ${c.text} ${c.border}`;
}

export function partyDotClass(abbr: string | null): string {
  if (!abbr || !PARTY_CHIP[abbr]) return "bg-stone-300";
  return PARTY_CHIP[abbr].dot;
}

// ── disclosure category ───────────────────────────────────────────────────────

export const CAT_META: Record<string, {
  label: string;
  Icon: typeof FileText;
  color: string;
  bg: string;
  border: string;
}> = {
  shareholding:     { label: "Shares & Investments", Icon: TrendingUp, color: "text-indigo-700", bg: "bg-indigo-50",  border: "border-indigo-200"  },
  directorship:     { label: "Directorship",         Icon: Building2,  color: "text-blue-700",   bg: "bg-blue-50",    border: "border-blue-200"    },
  consultancy:      { label: "Consultancy",           Icon: Briefcase,  color: "text-cyan-700",   bg: "bg-cyan-50",    border: "border-cyan-200"    },
  paid_employment:  { label: "Employment",            Icon: Wallet,     color: "text-emerald-700",bg: "bg-emerald-50", border: "border-emerald-200" },
  gift_hospitality: { label: "Gift / Hospitality",   Icon: Gift,       color: "text-amber-700",  bg: "bg-amber-50",   border: "border-amber-200"   },
  foreign_travel:   { label: "Foreign Travel",        Icon: Plane,      color: "text-sky-700",    bg: "bg-sky-50",     border: "border-sky-200"     },
  land_property:    { label: "Land & Property",       Icon: Home,       color: "text-stone-700",  bg: "bg-stone-50",   border: "border-stone-200"   },
  other:            { label: "Other Interest",        Icon: FileText,   color: "text-slate-600",  bg: "bg-slate-50",   border: "border-slate-200"   },
};

export function catMeta(cat: string | null | undefined) {
  return CAT_META[cat ?? ""] ?? CAT_META.other;
}

// ── amount heat colour ────────────────────────────────────────────────────────

export function amountHeatColor(zar: string | number | null | undefined): string {
  const n = typeof zar === "number" ? zar : parseFloat(zar ?? "0");
  if (isNaN(n)) return "text-slate-900";
  if (n >= 1e9) return "text-red-600";
  if (n >= 1e8) return "text-orange-600";
  if (n >= 1e7) return "text-amber-700";
  return "text-slate-900";
}

// ── name formatting ───────────────────────────────────────────────────────────

/** "Surname, Mr. Firstname" → "Firstname Surname" */
export function cleanName(raw: string | null | undefined): string {
  if (!raw) return "";
  const parts = raw.split(",");
  if (parts.length >= 2) {
    const surname = parts[0].trim();
    const rest = parts.slice(1).join(",").trim()
      .replace(/^(Mr|Ms|Mrs|Dr|Prof|Adv)\.?\s*/i, "");
    return `${rest} ${surname}`.trim();
  }
  return raw;
}
