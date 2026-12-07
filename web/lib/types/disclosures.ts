export interface Disclosure {
  id: string;
  mp_id: string;
  category: string;
  description: string | null;
  counterparty: string | null;
  value_zar: number | null;
}

export interface MP {
  id: string;
  full_name: string;
  known_as: string | null;
  party: string | null;
  chamber: string;
}

export interface MPGroup {
  mp: MP;
  disclosures: Disclosure[];
  totalValue: number;
}

export interface AllianceSection {
  alliance: {
    key: string;
    label: string;
    abbr: string;
    accent: string;
    bg: string;
    border: string;
  };
  groups: MPGroup[];
}
