export const ITEM_CATEGORIES = [
  "Electronics",
  "ID Cards",
  "Books",
  "Bags",
  "Accessories",
  "Clothing",
  "Keys",
  "Water Bottles",
  "Documents",
  "Other",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export type ItemStatus = "active" | "matched" | "recovered" | "closed";
export type ItemType = "lost" | "found";
export type UserRole = "user" | "admin";
export type CampusAffiliation = "student" | "faculty" | "staff" | "visitor";
export type ClaimStatus = "pending" | "approved" | "rejected";
export type NotificationType =
  | "match"
  | "claim_new"
  | "claim_approved"
  | "claim_rejected"
  | "item_recovered"
  | "inquiry"
  | "system";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  campus_affiliation: CampusAffiliation;
  department: string;
  bio: string;
  avatar_url: string;
  hide_contact_publicly: boolean;
  created_at: string;
  updated_at: string;
}

export interface LostItem {
  id: string;
  user_id: string;
  item_name: string;
  category: ItemCategory;
  description: string;
  color: string;
  last_seen_location: string;
  date_lost: string;
  image_url: string;
  additional_details: string;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
  reporter_name?: string;
  reporter_affiliation?: CampusAffiliation;
}

export interface FoundItem {
  id: string;
  user_id: string;
  item_name: string;
  category: ItemCategory;
  description: string;
  color: string;
  found_location: string;
  date_found: string;
  image_url: string;
  additional_information: string;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
  reporter_name?: string;
  reporter_affiliation?: CampusAffiliation;
}

export interface UnifiedItem {
  id: string;
  type: ItemType;
  user_id: string;
  item_name: string;
  category: ItemCategory;
  description: string;
  color: string;
  location: string;
  date: string;
  image_url: string;
  extra_notes: string;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
  reporter_name?: string;
  reporter_affiliation?: CampusAffiliation;
}

export interface VerificationAnswers {
  identifying_mark: string;
  contents_or_detail: string;
  exact_time_or_context: string;
}

export interface ClaimRecord {
  id: string;
  claimant_id: string;
  item_type: ItemType;
  lost_item_id: string | null;
  found_item_id: string | null;
  target_owner_id: string;
  verification_answers: VerificationAnswers;
  proof_description: string;
  contact_note: string;
  status: ClaimStatus;
  reviewer_id: string | null;
  reviewer_note: string;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  claimant_name?: string;
  item_name?: string;
  item_category?: ItemCategory;
  item_location?: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SafeInquiry {
  id: string;
  sender_id: string;
  recipient_id: string;
  item_type: ItemType;
  item_id: string;
  message: string;
  created_at: string;
  sender_name?: string;
}

export interface MatchResult {
  candidate: UnifiedItem;
  score: number;
  method: "AI Semantic Matching (OpenAI)" | "AI Semantic Matching (Gemini)" | "Rule-Based Attribute Matching";
  reasons: string[];
  breakdown: {
    category: number;
    name: number;
    description: number;
    color: number;
    location: number;
    date: number;
    aiAdjustment?: number;
  };
}

export interface PlatformStats {
  totalReports: number;
  activeLost: number;
  activeFound: number;
  itemsRecovered: number;
  totalClaims: number;
  approvedClaims: number;
  registeredUsers: number;
  mode: "supabase" | "local-dev";
}
