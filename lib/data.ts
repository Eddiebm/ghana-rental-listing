export type ProspectType =
  | "hospital"
  | "healthcare"
  | "staffing"
  | "corporate"
  | "insurance"
  | "government"
  | "other";

export type ProspectStatus =
  | "researched"
  | "contacted"
  | "replied"
  | "interested"
  | "not_interested";

export type Prospect = {
  id: string;
  company: string;
  type: ProspectType;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  notes?: string;
  status: ProspectStatus;
  frankDraft?: string;
  addedAt: string;
  lastContactedAt?: string;
};

export const SEED_PROSPECTS: Prospect[] = [
  // Hospitals
  { id: "p-1", company: "BJC HealthCare", type: "hospital", contactEmail: "housing@bjc.org", address: "4901 Forest Park Ave, St. Louis, MO 63108", notes: "Largest hospital system in St. Louis. Heavy travel nurse rotation.", status: "researched", addedAt: "2026-04-09T08:00:00Z" },
  { id: "p-2", company: "SSM Health St. Louis", type: "hospital", address: "10101 Woodfield Lane, St. Louis, MO 63132", notes: "Major Catholic health system. Multiple campuses across STL.", status: "researched", addedAt: "2026-04-09T08:01:00Z" },
  { id: "p-3", company: "Mercy Hospital", type: "hospital", address: "615 S New Ballas Rd, St. Louis, MO 63141", notes: "Frequently uses travel nurses on 13-week contracts.", status: "researched", addedAt: "2026-04-09T08:02:00Z" },
  // Staffing
  { id: "p-4", company: "AMN Healthcare", type: "staffing", contactEmail: "housing@amnhealthcare.com", notes: "Largest travel nurse staffing agency in the US. Places nurses across STL hospitals.", status: "researched", addedAt: "2026-04-09T08:03:00Z" },
  { id: "p-5", company: "Travel Nurse Across America", type: "staffing", notes: "Places travel nurses on 8–26 week contracts. Housing stipend model.", status: "researched", addedAt: "2026-04-09T08:04:00Z" },
  { id: "p-6", company: "Aya Healthcare", type: "staffing", notes: "Fast-growing travel nurse agency placing staff across Missouri.", status: "researched", addedAt: "2026-04-09T08:05:00Z" },
  // Corporate
  { id: "p-7", company: "Boeing Defense (St. Louis)", type: "corporate", address: "Berkeley, MO", notes: "Brings in engineers and contractors on multi-month projects.", status: "researched", addedAt: "2026-04-09T08:06:00Z" },
  { id: "p-8", company: "Emerson Electric", type: "corporate", address: "8000 W Florissant Ave, St. Louis, MO 63136", notes: "Global manufacturing HQ near Florissant property. Regular out-of-town staff.", status: "researched", addedAt: "2026-04-09T08:07:00Z" },
  { id: "p-9", company: "National Corporate Housing", type: "corporate", notes: "Corporate housing broker placing workers across the US. High volume.", status: "researched", addedAt: "2026-04-09T08:08:00Z" },
  { id: "p-10", company: "Graebel Companies", type: "corporate", notes: "Global relocation management company. Handles corporate moves into St. Louis.", status: "researched", addedAt: "2026-04-09T08:09:00Z" },
  // Insurance / Relocation
  { id: "p-11", company: "Centene Corporation", type: "insurance", address: "7700 Forsyth Blvd, Clayton, MO 63105", notes: "Fortune 500 health insurer HQ'd in Clayton. Frequent staff relocations.", status: "researched", addedAt: "2026-04-09T08:10:00Z" },
  { id: "p-12", company: "State Farm Claims", type: "insurance", notes: "Places displaced policyholders in temp housing after home losses. High volume during storm season.", status: "researched", addedAt: "2026-04-09T08:11:00Z" },
  { id: "p-13", company: "Allstate Additional Living Expense", type: "insurance", notes: "Pays for temporary housing for displaced insureds. Bills directly to insurance.", status: "researched", addedAt: "2026-04-09T08:12:00Z" },
  { id: "p-14", company: "SIRVA Relocation", type: "corporate", notes: "One of the largest relocation management companies. Moves executives and families into STL.", status: "researched", addedAt: "2026-04-09T08:13:00Z" },
  { id: "p-15", company: "Cartus Relocation", type: "corporate", notes: "Major corporate relocation firm. Manages temporary housing for relocating employees.", status: "researched", addedAt: "2026-04-09T08:14:00Z" },
  // Government
  { id: "p-16", company: "FEMA / Missouri SEMA", type: "government", notes: "Disaster relief workers need furnished housing for weeks or months.", status: "researched", addedAt: "2026-04-09T08:15:00Z" },
];

export type Property = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  beds: number;
  baths: number;
  rent: number;
  utilities: string;
  link: string;
  email: string;
  active: boolean;
  occupiedUntil?: string; // ISO date — still market with next opening
};

export type StaffMember = {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: "cleaning" | "welcome" | "both";
  propertyIds: string[];
  active: boolean;
};

export type Inquiry = {
  id: string;
  propertyId: string;
  from: string;
  email: string;
  phone?: string;
  message: string;
  receivedAt: string;
  status: "new" | "replied" | "intake" | "approved" | "declined";
  frankDraft?: string;
  moveIn?: string;
  duration?: string;
  occupants?: number;
  purpose?: string;
};

export type Tenant = {
  id: string;
  propertyId: string;
  name: string;
  email: string;
  phone: string;
  moveIn: string;
  moveOut: string;
  rent: number;
  status: "pending" | "active" | "departed";
  leagueSigned: boolean;
  creditCleared: boolean;
  securityPaid: boolean;
  staffAlerted: boolean;
};

export const PROPERTIES: Property[] = [
  {
    id: "prop-1",
    name: "Auntie Comfort's Oasis",
    address: "Florissant, MO",
    city: "Florissant",
    state: "MO",
    beds: 3,
    baths: 2,
    rent: 2000,
    utilities: "Utilities + internet included (cap $150)",
    link: "https://www.furnishedfinder.com/property/467891_1",
    email: "auntiecomfortoasis@gmail.com",
    active: true,
  },
  {
    id: "prop-2",
    name: "Ohio Ave St. Louis",
    address: "3831 Ohio Ave, St. Louis, MO 63118",
    city: "St. Louis",
    state: "MO",
    beds: 4,
    baths: 2,
    rent: 2895,
    utilities: "Utilities + internet included (cap $150)",
    link: "https://www.furnishedfinder.com/property/401550_1",
    email: "ayiteybm@gmail.com",
    active: true,
  },
  {
    id: "prop-3",
    name: "Jessie and James Oasis",
    address: "3436 Humphrey St, St. Louis, MO 63116",
    city: "St. Louis",
    state: "MO",
    beds: 3,
    baths: 1,
    rent: 2300,
    utilities: "Utilities + internet included (cap $200)",
    link: "https://www.furnishedfinder.com/property/304446_1",
    email: "sybildobbs@gmail.com",
    active: true,
  },
];

export const STAFF: StaffMember[] = [
  {
    id: "staff-1",
    name: "Eddie Bannerman-Menson",
    phone: "+14055106989",
    email: "eddie@bannermanmenson.com",
    role: "both",
    propertyIds: ["prop-1", "prop-2", "prop-3"],
    active: true,
  },
];

