"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { Search, Loader2, ShieldAlert, UserCircle } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { cleanName, fmtAmount, partyAbbr } from "@/lib/fmt";

// ── types ─────────────────────────────────────────────────────────────────────

type FlagHit = {
  id: string;
  public_text: string | null;
  inputs: {
    mp_name?: string | null;
    tender_company?: string | null;
    tender_amount_zar?: string | null;
  } | null;
};

type MpHit = {
  id: string;
  full_name: string;
  known_as: string | null;
  party: string | null;
};

export type SearchState = {
  flags: FlagHit[];
  mps: MpHit[];
  loading: boolean;
  empty: boolean;
};

// ── hook ──────────────────────────────────────────────────────────────────────

export function useGlobalSearch(query: string): SearchState {
  const [state, setState] = useState<SearchState>({
    flags: [],
    mps: [],
    loading: false,
    empty: false,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setState({ flags: [], mps: [], loading: false, empty: false });
      return;
    }

    setState((s) => ({ ...s, loading: true, empty: false }));
    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(async () => {
      const sb = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      );

      const [flagRes, mpRes] = await Promise.all([
        sb
          .from("v_flags_public")
          .select("id, public_text, inputs")
          .ilike("public_text", `%${q}%`)
          .limit(5),
        sb
          .from("v_mps_public")
          .select("id, full_name, known_as, party")
          .or(`full_name.ilike.%${q}%,known_as.ilike.%${q}%`)
          .order("full_name")
          .limit(5),
      ]);

      const flags = (flagRes.data as FlagHit[]) ?? [];
      const mps = (mpRes.data as MpHit[]) ?? [];

      setState({
        flags,
        mps,
        loading: false,
        empty: flags.length === 0 && mps.length === 0,
      });
    }, 280);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  return state;
}

// ── component ─────────────────────────────────────────────────────────────────

type Props = {
  placeholder?: string;
  inputClassName?: string;
  onNavigate?: () => void;
};

export function GlobalSearch({ placeholder = "Search MP, company…", inputClassName, onNavigate }: Props) {
  const [query, setQuery] = useState("");
  const { flags, mps, loading, empty } = useGlobalSearch(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const q = query.trim();
  const open = q.length >= 2;

  // cmd+k / ctrl+k to focus
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  const handleNav = useCallback(() => {
    setQuery("");
    onNavigate?.();
  }, [onNavigate]);

  return (
    <div className="relative">
      <div className="relative">
        {loading
          ? <Loader2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400 animate-spin" />
          : <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />}
        <input
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") { setQuery(""); inputRef.current?.blur(); } }}
          className={
            inputClassName ??
            "w-full pl-9 pr-3 py-2 text-xs bg-white border border-stone-200 focus:outline-none focus:border-stone-500 transition-colors placeholder:text-stone-400"
          }
        />
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 border border-stone-200 border-t-0 bg-white shadow-lg overflow-hidden">
          {/* flags group */}
          {flags.length > 0 && (
            <>
              <p className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-stone-400 bg-stone-50 border-b border-stone-100">
                Findings
              </p>
              {flags.map((f) => {
                const name = cleanName(f.inputs?.mp_name);
                const company = f.inputs?.tender_company ?? null;
                const amount = fmtAmount(f.inputs?.tender_amount_zar);
                return (
                  <Link
                    key={f.id}
                    href={`/flags/${f.id}`}
                    onClick={handleNav}
                    className="flex items-start gap-2.5 px-3 py-2.5 hover:bg-stone-50 border-b border-stone-100 last:border-0 transition-colors group"
                  >
                    <ShieldAlert size={12} className="text-red-500 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate leading-tight">
                        {name ?? company ?? "Procurement flag"}
                      </p>
                      {company && name && (
                        <p className="text-[11px] text-red-600 truncate">{company}</p>
                      )}
                    </div>
                    <span className="text-[11px] font-black tabular-nums text-slate-500 shrink-0 mt-0.5">
                      {amount}
                    </span>
                  </Link>
                );
              })}
            </>
          )}

          {/* MPs group */}
          {mps.length > 0 && (
            <>
              <p className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-stone-400 bg-stone-50 border-b border-stone-100">
                Members
              </p>
              {mps.map((mp) => {
                const abbr = partyAbbr(mp.party);
                return (
                  <Link
                    key={mp.id}
                    href="/disclosures"
                    onClick={handleNav}
                    className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-stone-50 border-b border-stone-100 last:border-0 transition-colors group"
                  >
                    <UserCircle size={13} className="text-stone-300 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {mp.known_as ?? mp.full_name}
                      </p>
                    </div>
                    {abbr && (
                      <span className="text-[9px] font-bold text-stone-400 shrink-0">{abbr}</span>
                    )}
                  </Link>
                );
              })}
            </>
          )}

          {empty && (
            <p className="px-3 py-4 text-xs text-stone-400">
              No results for &ldquo;{q}&rdquo;
            </p>
          )}
        </div>
      )}
    </div>
  );
}
