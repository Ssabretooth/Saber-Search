"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Search, Loader2, UserCircle, ArrowRight } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { useAuth } from "@/lib/auth-context";

type MpResult = {
  id: string;
  full_name: string;
  known_as: string | null;
  party: string | null;
};

function useSearch(query: string) {
  const [results, setResults] = useState<MpResult[]>([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setLoading(false); return; }
    setLoading(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const sb = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      );
      const { data } = await sb
        .from("v_mps_public")
        .select("id, full_name, known_as, party")
        .or(`full_name.ilike.%${q}%,known_as.ilike.%${q}%,party.ilike.%${q}%`)
        .order("full_name")
        .limit(8);
      setResults((data as MpResult[]) ?? []);
      setLoading(false);
    }, 280);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [query]);

  return { results, loading };
}

export function HomeClient() {
  const { user, profile, loading } = useAuth();
  const [search, setSearch] = useState("");
  const { results, loading: searching } = useSearch(search);
  const q = search.trim();

  return (
    <div className="space-y-6">
      {/* search */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">
          Search members
        </p>
        <div className="relative">
          {searching
            ? <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 animate-spin" />
            : <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />}
          <input
            type="search"
            placeholder="MP name, party, company…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-900 transition-shadow"
          />
        </div>

        {q.length >= 2 && (
          <div className="bg-white border border-stone-200 border-t-0 shadow-lg overflow-hidden">
            {results.length === 0 && !searching && (
              <p className="px-4 py-4 text-sm text-stone-400">No members match &ldquo;{q}&rdquo;</p>
            )}
            {results.map((mp) => (
              <Link
                key={mp.id}
                href={`/disclosures`}
                className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50 border-b border-stone-100 last:border-0 transition-colors group"
              >
                <UserCircle className="w-6 h-6 text-stone-300 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {mp.known_as ?? mp.full_name}
                  </p>
                  {mp.party && (
                    <p className="text-xs text-stone-400 truncate">{mp.party}</p>
                  )}
                </div>
                <ArrowRight size={12} className="text-stone-300 group-hover:text-stone-600 shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* auth CTA */}
      {!loading && !user && (
        <div className="border border-stone-200 bg-white px-5 py-4">
          <p className="text-sm font-semibold text-slate-900 mb-1">
            Track findings over time
          </p>
          <p className="text-xs text-stone-500 mb-3">
            Create an account to receive alerts when new procurement relationships are flagged.
          </p>
          <div className="flex gap-2">
            <Link
              href="/signup"
              className="bg-slate-900 text-white px-4 py-2 text-xs font-bold tracking-wide hover:bg-slate-700 transition-colors"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="border border-stone-300 text-slate-700 px-4 py-2 text-xs font-semibold hover:bg-stone-50 transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}

      {user && profile?.first_name && (
        <p className="text-xs text-stone-400">
          Signed in as {profile.first_name}
        </p>
      )}
    </div>
  );
}
