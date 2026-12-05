import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  LOCAL_UPLOADS_DIR,
  readLocalDb,
  stripPasswordHash,
  updateLocalDb,
} from "@/lib/db/local-store";
import { maskDisplayName, toUnifiedFoundItem, toUnifiedLostItem } from "@/lib/utils";
import type {
  ClaimRecord,
  ClaimStatus,
  FoundItem,
  ItemCategory,
  ItemStatus,
  ItemType,
  LostItem,
  NotificationRecord,
  NotificationType,
  PlatformStats,
  SafeInquiry,
  UnifiedItem,
  UserProfile,
  UserRole,
  VerificationAnswers,
} from "@/types";

export interface ItemFilters {
  type?: "all" | ItemType;
  q?: string;
  category?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: "all" | ItemStatus;
  sort?: "latest" | "oldest";
  userId?: string;
  limit?: number;
}

async function getSupabaseDbClient() {
  const admin = createSupabaseAdminClient();
  if (admin) return admin;
  return await createSupabaseServerClient();
}

export async function getPlatformStats(): Promise<PlatformStats> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) {
      return {
        totalReports: 0,
        activeLost: 0,
        activeFound: 0,
        itemsRecovered: 0,
        totalClaims: 0,
        approvedClaims: 0,
        registeredUsers: 0,
        mode: "supabase",
      };
    }

    const [lostRes, foundRes, claimsRes, usersRes] = await Promise.all([
      client.from("lost_items").select("id, status"),
      client.from("found_items").select("id, status"),
      client.from("claims").select("id, status"),
      client.from("profiles").select("id", { count: "exact", head: true }),
    ]);

    const lost = (lostRes.data ?? []) as Array<{ id: string; status: ItemStatus }>;
    const found = (foundRes.data ?? []) as Array<{ id: string; status: ItemStatus }>;
    const claims = (claimsRes.data ?? []) as Array<{ id: string; status: ClaimStatus }>;

    return {
      totalReports: lost.length + found.length,
      activeLost: lost.filter((i) => i.status === "active" || i.status === "matched").length,
      activeFound: found.filter((i) => i.status === "active" || i.status === "matched").length,
      itemsRecovered:
        lost.filter((i) => i.status === "recovered").length +
        found.filter((i) => i.status === "recovered").length,
      totalClaims: claims.length,
      approvedClaims: claims.filter((c) => c.status === "approved").length,
      registeredUsers: usersRes.count ?? 0,
      mode: "supabase",
    };
  }

  const db = await readLocalDb();
  return {
    totalReports: db.lost_items.length + db.found_items.length,
    activeLost: db.lost_items.filter((i) => i.status === "active" || i.status === "matched").length,
    activeFound: db.found_items.filter((i) => i.status === "active" || i.status === "matched").length,
    itemsRecovered:
      db.lost_items.filter((i) => i.status === "recovered").length +
      db.found_items.filter((i) => i.status === "recovered").length,
    totalClaims: db.claims.length,
    approvedClaims: db.claims.filter((c) => c.status === "approved").length,
    registeredUsers: db.users.length,
    mode: "local-dev",
  };
}

export async function listItems(filters: ItemFilters = {}): Promise<UnifiedItem[]> {
  const {
    type = "all",
    q = "",
    category = "",
    location = "",
    dateFrom = "",
    dateTo = "",
    status = "all",
    sort = "latest",
    userId = "",
    limit,
  } = filters;

  let items: UnifiedItem[] = [];

  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return [];

    const profileMap = new Map<string, { full_name: string; campus_affiliation: UserProfile["campus_affiliation"] }>();
    const { data: profilesData } = await client
      .from("profiles")
      .select("id, full_name, campus_affiliation");
    for (const p of profilesData ?? []) {
      profileMap.set(p.id, {
        full_name: p.full_name,
        campus_affiliation: p.campus_affiliation,
      });
    }

    if (type === "all" || type === "lost") {
      let query = client.from("lost_items").select("*");
      if (userId) query = query.eq("user_id", userId);
      const { data } = await query;
      for (const row of (data ?? []) as LostItem[]) {
        const prof = profileMap.get(row.user_id);
        items.push(
          toUnifiedLostItem({
            ...row,
            reporter_name: maskDisplayName(prof?.full_name),
            reporter_affiliation: prof?.campus_affiliation,
          })
        );
      }
    }

    if (type === "all" || type === "found") {
      let query = client.from("found_items").select("*");
      if (userId) query = query.eq("user_id", userId);
      const { data } = await query;
      for (const row of (data ?? []) as FoundItem[]) {
        const prof = profileMap.get(row.user_id);
        items.push(
          toUnifiedFoundItem({
            ...row,
            reporter_name: maskDisplayName(prof?.full_name),
            reporter_affiliation: prof?.campus_affiliation,
          })
        );
      }
    }
  } else {
    const db = await readLocalDb();
    const userMap = new Map(db.users.map((u) => [u.id, u]));

    if (type === "all" || type === "lost") {
      for (const row of db.lost_items) {
        if (userId && row.user_id !== userId) continue;
        const prof = userMap.get(row.user_id);
        items.push(
          toUnifiedLostItem({
            ...row,
            reporter_name: maskDisplayName(prof?.full_name),
            reporter_affiliation: prof?.campus_affiliation,
          })
        );
      }
    }

    if (type === "all" || type === "found") {
      for (const row of db.found_items) {
        if (userId && row.user_id !== userId) continue;
        const prof = userMap.get(row.user_id);
        items.push(
          toUnifiedFoundItem({
            ...row,
            reporter_name: maskDisplayName(prof?.full_name),
            reporter_affiliation: prof?.campus_affiliation,
          })
        );
      }
    }
  }

  const queryTerm = q.trim().toLowerCase();
  const locTerm = location.trim().toLowerCase();

  items = items.filter((item) => {
    if (status !== "all" && item.status !== status) return false;
    if (category && category !== "all" && item.category !== category) return false;
    if (locTerm && !item.location.toLowerCase().includes(locTerm)) return false;
    if (dateFrom && item.date < dateFrom) return false;
    if (dateTo && item.date > dateTo) return false;
    if (queryTerm) {
      const haystack =
        `${item.item_name} ${item.category} ${item.description} ${item.color} ${item.location} ${item.extra_notes}`.toLowerCase();
      if (!haystack.includes(queryTerm)) return false;
    }
    return true;
  });

  items.sort((a, b) => {
    const ta = new Date(a.created_at).getTime();
    const tb = new Date(b.created_at).getTime();
    return sort === "oldest" ? ta - tb : tb - ta;
  });

  if (limit && limit > 0) {
    return items.slice(0, limit);
  }
  return items;
}

export async function getItemById(type: ItemType, id: string): Promise<UnifiedItem | null> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return null;
    const table = type === "lost" ? "lost_items" : "found_items";
    const { data } = await client.from(table).select("*").eq("id", id).single();
    if (!data) return null;
    const { data: prof } = await client
      .from("profiles")
      .select("full_name, campus_affiliation")
      .eq("id", data.user_id)
      .single();
    if (type === "lost") {
      return toUnifiedLostItem({
        ...(data as LostItem),
        reporter_name: maskDisplayName(prof?.full_name),
        reporter_affiliation: prof?.campus_affiliation,
      });
    }
    return toUnifiedFoundItem({
      ...(data as FoundItem),
      reporter_name: maskDisplayName(prof?.full_name),
      reporter_affiliation: prof?.campus_affiliation,
    });
  }

  const db = await readLocalDb();
  if (type === "lost") {
    const item = db.lost_items.find((i) => i.id === id);
    if (!item) return null;
    const prof = db.users.find((u) => u.id === item.user_id);
    return toUnifiedLostItem({
      ...item,
      reporter_name: maskDisplayName(prof?.full_name),
      reporter_affiliation: prof?.campus_affiliation,
    });
  } else {
    const item = db.found_items.find((i) => i.id === id);
    if (!item) return null;
    const prof = db.users.find((u) => u.id === item.user_id);
    return toUnifiedFoundItem({
      ...item,
      reporter_name: maskDisplayName(prof?.full_name),
      reporter_affiliation: prof?.campus_affiliation,
    });
  }
}

export async function createLostItem(
  userId: string,
  input: {
    item_name: string;
    category: ItemCategory;
    description: string;
    color: string;
    last_seen_location: string;
    date_lost: string;
    image_url?: string;
    additional_details?: string;
  }
): Promise<UnifiedItem> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) throw new Error("Database client unavailable.");
    const { data, error } = await client
      .from("lost_items")
      .insert({
        user_id: userId,
        item_name: input.item_name,
        category: input.category,
        description: input.description,
        color: input.color,
        last_seen_location: input.last_seen_location,
        date_lost: input.date_lost,
        image_url: input.image_url || "",
        additional_details: input.additional_details || "",
        status: "active",
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to create lost item.");
    return toUnifiedLostItem(data as LostItem);
  }

  const now = new Date().toISOString();
  const created: LostItem = {
    id: crypto.randomUUID(),
    user_id: userId,
    item_name: input.item_name,
    category: input.category,
    description: input.description,
    color: input.color,
    last_seen_location: input.last_seen_location,
    date_lost: input.date_lost,
    image_url: input.image_url || "",
    additional_details: input.additional_details || "",
    status: "active",
    created_at: now,
    updated_at: now,
  };

  await updateLocalDb((db) => {
    db.lost_items.unshift(created);
  });

  return toUnifiedLostItem(created);
}

export async function createFoundItem(
  userId: string,
  input: {
    item_name: string;
    category: ItemCategory;
    description: string;
    color: string;
    found_location: string;
    date_found: string;
    image_url?: string;
    additional_information?: string;
  }
): Promise<UnifiedItem> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) throw new Error("Database client unavailable.");
    const { data, error } = await client
      .from("found_items")
      .insert({
        user_id: userId,
        item_name: input.item_name,
        category: input.category,
        description: input.description,
        color: input.color,
        found_location: input.found_location,
        date_found: input.date_found,
        image_url: input.image_url || "",
        additional_information: input.additional_information || "",
        status: "active",
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to create found item.");
    return toUnifiedFoundItem(data as FoundItem);
  }

  const now = new Date().toISOString();
  const created: FoundItem = {
    id: crypto.randomUUID(),
    user_id: userId,
    item_name: input.item_name,
    category: input.category,
    description: input.description,
    color: input.color,
    found_location: input.found_location,
    date_found: input.date_found,
    image_url: input.image_url || "",
    additional_information: input.additional_information || "",
    status: "active",
    created_at: now,
    updated_at: now,
  };

  await updateLocalDb((db) => {
    db.found_items.unshift(created);
  });

  return toUnifiedFoundItem(created);
}

export async function updateItemStatus(
  type: ItemType,
  id: string,
  status: ItemStatus
): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return false;
    const table = type === "lost" ? "lost_items" : "found_items";
    const { error } = await client.from(table).update({ status }).eq("id", id);
    return !error;
  }

  return await updateLocalDb((db) => {
    const list = type === "lost" ? db.lost_items : db.found_items;
    const found = list.find((i) => i.id === id);
    if (!found) return false;
    found.status = status;
    found.updated_at = new Date().toISOString();
    return true;
  });
}

export async function deleteItem(type: ItemType, id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return false;
    const table = type === "lost" ? "lost_items" : "found_items";
    const { error } = await client.from(table).delete().eq("id", id);
    return !error;
  }

  return await updateLocalDb((db) => {
    if (type === "lost") {
      const before = db.lost_items.length;
      db.lost_items = db.lost_items.filter((i) => i.id !== id);
      return db.lost_items.length < before;
    } else {
      const before = db.found_items.length;
      db.found_items = db.found_items.filter((i) => i.id !== id);
      return db.found_items.length < before;
    }
  });
}

export async function createClaim(input: {
  claimant_id: string;
  item_type: ItemType;
  item_id: string;
  target_owner_id: string;
  verification_answers: VerificationAnswers;
  proof_description: string;
  contact_note: string;
}): Promise<ClaimRecord> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) throw new Error("Database client unavailable.");
    const { data, error } = await client
      .from("claims")
      .insert({
        claimant_id: input.claimant_id,
        item_type: input.item_type,
        lost_item_id: input.item_type === "lost" ? input.item_id : null,
        found_item_id: input.item_type === "found" ? input.item_id : null,
        target_owner_id: input.target_owner_id,
        verification_answers: input.verification_answers,
        proof_description: input.proof_description,
        contact_note: input.contact_note,
        status: "pending",
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to submit claim.");
    return data as ClaimRecord;
  }

  const now = new Date().toISOString();
  const claim: ClaimRecord = {
    id: crypto.randomUUID(),
    claimant_id: input.claimant_id,
    item_type: input.item_type,
    lost_item_id: input.item_type === "lost" ? input.item_id : null,
    found_item_id: input.item_type === "found" ? input.item_id : null,
    target_owner_id: input.target_owner_id,
    verification_answers: input.verification_answers,
    proof_description: input.proof_description,
    contact_note: input.contact_note,
    status: "pending",
    reviewer_id: null,
    reviewer_note: "",
    reviewed_at: null,
    created_at: now,
    updated_at: now,
  };

  await updateLocalDb((db) => {
    db.claims.unshift(claim);
  });

  return claim;
}

export async function listClaims(options: {
  userId?: string;
  isAdmin?: boolean;
}): Promise<ClaimRecord[]> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return [];
    let query = client.from("claims").select("*").order("created_at", { ascending: false });
    if (!options.isAdmin && options.userId) {
      query = query.or(
        `claimant_id.eq.${options.userId},target_owner_id.eq.${options.userId}`
      );
    }
    const { data } = await query;
    const claims = (data ?? []) as ClaimRecord[];

    const [profilesRes, lostRes, foundRes] = await Promise.all([
      client.from("profiles").select("id, full_name"),
      client.from("lost_items").select("id, item_name, category, last_seen_location"),
      client.from("found_items").select("id, item_name, category, found_location"),
    ]);

    const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name]));
    const lostMap = new Map((lostRes.data ?? []).map((i) => [i.id, i]));
    const foundMap = new Map((foundRes.data ?? []).map((i) => [i.id, i]));

    return claims.map((c) => {
      const target =
        c.item_type === "found" && c.found_item_id
          ? foundMap.get(c.found_item_id)
          : c.lost_item_id
          ? lostMap.get(c.lost_item_id)
          : undefined;
      return {
        ...c,
        claimant_name: maskDisplayName(profileMap.get(c.claimant_id)),
        item_name: target?.item_name || "Reported Item",
        item_category: target?.category,
        item_location:
          target && "found_location" in target
            ? target.found_location
            : target && "last_seen_location" in target
            ? target.last_seen_location
            : "",
      };
    });
  }

  const db = await readLocalDb();
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const lostMap = new Map(db.lost_items.map((i) => [i.id, i]));
  const foundMap = new Map(db.found_items.map((i) => [i.id, i]));

  return db.claims
    .filter((c) => {
      if (options.isAdmin) return true;
      if (!options.userId) return false;
      return c.claimant_id === options.userId || c.target_owner_id === options.userId;
    })
    .map((c) => {
      const target =
        c.item_type === "found" && c.found_item_id
          ? foundMap.get(c.found_item_id)
          : c.lost_item_id
          ? lostMap.get(c.lost_item_id)
          : undefined;
      return {
        ...c,
        claimant_name: maskDisplayName(userMap.get(c.claimant_id)?.full_name),
        item_name: target?.item_name || "Reported Item",
        item_category: target?.category,
        item_location:
          target && "found_location" in target
            ? target.found_location
            : target && "last_seen_location" in target
            ? target.last_seen_location
            : "",
      };
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function getClaimById(id: string): Promise<ClaimRecord | null> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return null;
    const { data } = await client.from("claims").select("*").eq("id", id).single();
    return (data as ClaimRecord) || null;
  }
  const db = await readLocalDb();
  return db.claims.find((c) => c.id === id) ?? null;
}

export async function reviewClaim(
  claimId: string,
  reviewerId: string,
  status: "approved" | "rejected",
  reviewerNote: string
): Promise<ClaimRecord | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return null;
    const { data, error } = await client
      .from("claims")
      .update({
        status,
        reviewer_id: reviewerId,
        reviewer_note: reviewerNote,
        reviewed_at: now,
      })
      .eq("id", claimId)
      .select("*")
      .single();
    if (error || !data) return null;

    const claim = data as ClaimRecord;
    if (status === "approved") {
      if (claim.item_type === "found" && claim.found_item_id) {
        await client
          .from("found_items")
          .update({ status: "recovered" })
          .eq("id", claim.found_item_id);
      } else if (claim.item_type === "lost" && claim.lost_item_id) {
        await client
          .from("lost_items")
          .update({ status: "recovered" })
          .eq("id", claim.lost_item_id);
      }
    }
    return claim;
  }

  return await updateLocalDb((db) => {
    const claim = db.claims.find((c) => c.id === claimId);
    if (!claim) return null;
    claim.status = status;
    claim.reviewer_id = reviewerId;
    claim.reviewer_note = reviewerNote;
    claim.reviewed_at = now;
    claim.updated_at = now;

    if (status === "approved") {
      if (claim.item_type === "found" && claim.found_item_id) {
        const found = db.found_items.find((i) => i.id === claim.found_item_id);
        if (found) {
          found.status = "recovered";
          found.updated_at = now;
        }
      } else if (claim.item_type === "lost" && claim.lost_item_id) {
        const lost = db.lost_items.find((i) => i.id === claim.lost_item_id);
        if (lost) {
          lost.status = "recovered";
          lost.updated_at = now;
        }
      }
    }
    return claim;
  });
}

export async function createNotification(input: {
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}): Promise<NotificationRecord> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) throw new Error("Database client unavailable.");
    const { data, error } = await client
      .from("notifications")
      .insert({
        user_id: input.user_id,
        type: input.type,
        title: input.title,
        message: input.message,
        link: input.link || "",
        metadata: input.metadata || {},
        is_read: false,
      })
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to create notification.");
    return data as NotificationRecord;
  }

  const notification: NotificationRecord = {
    id: crypto.randomUUID(),
    user_id: input.user_id,
    type: input.type,
    title: input.title,
    message: input.message,
    link: input.link || "",
    is_read: false,
    metadata: input.metadata || {},
    created_at: new Date().toISOString(),
  };

  await updateLocalDb((db) => {
    db.notifications.unshift(notification);
  });

  return notification;
}

export async function listNotifications(userId: string): Promise<NotificationRecord[]> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return [];
    const { data } = await client
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    return (data ?? []) as NotificationRecord[];
  }

  const db = await readLocalDb();
  return db.notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 50);
}

export async function markNotificationsRead(userId: string, notificationId?: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return;
    let query = client.from("notifications").update({ is_read: true }).eq("user_id", userId);
    if (notificationId) {
      query = query.eq("id", notificationId);
    }
    await query;
    return;
  }

  await updateLocalDb((db) => {
    for (const n of db.notifications) {
      if (n.user_id !== userId) continue;
      if (!notificationId || n.id === notificationId) {
        n.is_read = true;
      }
    }
  });
}

export async function createSafeInquiry(input: {
  sender_id: string;
  recipient_id: string;
  item_type: ItemType;
  item_id: string;
  message: string;
}): Promise<SafeInquiry> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) throw new Error("Database client unavailable.");
    const { data, error } = await client
      .from("safe_inquiries")
      .insert(input)
      .select("*")
      .single();
    if (error || !data) throw new Error(error?.message || "Failed to send safe message.");
    return data as SafeInquiry;
  }

  const inquiry: SafeInquiry = {
    id: crypto.randomUUID(),
    ...input,
    created_at: new Date().toISOString(),
  };

  await updateLocalDb((db) => {
    db.safe_inquiries.unshift(inquiry);
  });

  return inquiry;
}

export async function listProfiles(): Promise<UserProfile[]> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return [];
    const { data } = await client
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as UserProfile[];
  }

  const db = await readLocalDb();
  return db.users
    .map(stripPasswordHash)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function updateProfile(
  userId: string,
  updates: Partial<
    Pick<UserProfile, "full_name" | "campus_affiliation" | "department" | "bio" | "hide_contact_publicly">
  >
): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return null;
    const { data } = await client
      .from("profiles")
      .update(updates)
      .eq("id", userId)
      .select("*")
      .single();
    return (data as UserProfile) || null;
  }

  return await updateLocalDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;
    if (updates.full_name !== undefined) user.full_name = updates.full_name;
    if (updates.campus_affiliation !== undefined) user.campus_affiliation = updates.campus_affiliation;
    if (updates.department !== undefined) user.department = updates.department;
    if (updates.bio !== undefined) user.bio = updates.bio;
    if (updates.hide_contact_publicly !== undefined) {
      user.hide_contact_publicly = updates.hide_contact_publicly;
    }
    user.updated_at = new Date().toISOString();
    return stripPasswordHash(user);
  });
}

export async function updateUserRole(userId: string, role: UserRole): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) return null;
    const { data } = await client
      .from("profiles")
      .update({ role })
      .eq("id", userId)
      .select("*")
      .single();
    return (data as UserProfile) || null;
  }

  return await updateLocalDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;
    user.role = role;
    user.updated_at = new Date().toISOString();
    return stripPasswordHash(user);
  });
}

export async function saveUploadedImage(userId: string, file: File): Promise<string> {
  const allowedTypes: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
  };
  const ext = allowedTypes[file.type];
  if (!ext) {
    throw new Error("Only JPEG, PNG, WEBP, or GIF images are supported.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be 5 MB or smaller.");
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const filename = `${crypto.randomUUID()}${ext}`;

  if (isSupabaseConfigured()) {
    const client = await getSupabaseDbClient();
    if (!client) throw new Error("Storage client unavailable.");
    const storagePath = `${userId}/${filename}`;
    const { error } = await client.storage.from("item-images").upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      throw new Error(`Image upload failed: ${error.message}`);
    }
    const { data } = client.storage.from("item-images").getPublicUrl(storagePath);
    return data.publicUrl;
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const target = path.join(LOCAL_UPLOADS_DIR, filename);
  await fs.writeFile(target, buffer);
  return `/api/uploads/${filename}`;
}
