"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { GlobalSearch } from "@/components/global-search";

export function HomeClient() {
  const { user, profile, loading } = useAuth();

  return (
    <div className="space-y-6">
      {/* global search */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">
          Search findings
        </p>
        <GlobalSearch placeholder="MP name, company, keyword…" />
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
