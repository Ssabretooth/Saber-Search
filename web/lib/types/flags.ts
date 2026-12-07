export type FlagType =
  | "outlier_expense"
  | "disclosure_inconsistency"
  | "cipc_directorship_match"
  | "procurement_relationship"
  | "civil_proceeding"
  | "criminal_charge_pending"
  | "acquitted"
  | "convicted_appeal_pending"
  | "convicted_final";

export type JudicialStatus =
  | "charge_pending"
  | "acquitted"
  | "convicted_appeal_pending"
  | "convicted_final"
  | "civil_matter";

export type FeedFlag = {
  id: string;
  public_text: string | null;
  inputs: {
    mp_name?: string | null;
    mp_party?: string | null;
    tender_company?: string | null;
    tender_amount_zar?: string | null;
    award_date?: string | null;
    department?: string | null;
    disclosure_category?: string | null;
    disclosure_counterparty?: string | null;
    match_reason?: string | null;
  } | null;
};
