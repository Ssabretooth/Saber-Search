import { cache } from "react";
import { getSupabase } from "@/lib/supabase";

export type FlagInputs = {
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

export type Flag = {
  id: string;
  flag_type: string;
  public_text: string | null;
  rule_id: string | null;
  subject_id: string | null;
  inputs: FlagInputs | null;
  computed_value: number | null;
  reviewed_at: string | null;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getFlag = cache(async (id: string): Promise<Flag | null> => {
  if (!UUID_RE.test(id)) return null;
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("v_flags_public")
    .select("id, flag_type, public_text, rule_id, subject_id, inputs, computed_value, reviewed_at")
    .eq("id", id)
    .single();
  if (error || !data) return null;
  return data as Flag;
});

export function cleanName(raw: string | null | undefined): string {
  if (!raw) return "";
  const parts = raw.split(",");
  if (parts.length >= 2) {
    const surname = parts[0].trim();
    const rest = parts.slice(1).join(",").trim().replace(/^(Mr|Ms|Mrs|Dr|Prof|Adv)\.?\s*/i, "");
    return `${rest} ${surname}`.trim();
  }
  return raw;
}

export function fmtAmount(zar: string | null | undefined): string {
  if (!zar) return "—";
  const n = parseFloat(zar);
  if (isNaN(n)) return "—";
  if (n >= 1e9) return `R${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `R${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `R${(n / 1e3).toFixed(0)}K`;
  return `R${n.toLocaleString("en-ZA")}`;
}
