import { z } from "zod";
import { ITEM_CATEGORIES } from "@/types";

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name (at least 2 characters).").max(80),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100, "Password is too long."),
  campus_affiliation: z.enum(["student", "faculty", "staff", "visitor"]).default("student"),
  department: z.string().trim().max(100).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Please enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().optional().default(""),
  password: z.string().min(8, "New password must be at least 8 characters.").max(100),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  campus_affiliation: z.enum(["student", "faculty", "staff", "visitor"]),
  department: z.string().trim().max(100).optional().default(""),
  bio: z.string().trim().max(300).optional().default(""),
  hide_contact_publicly: z.boolean().default(true),
});

export const lostItemSchema = z.object({
  item_name: z.string().trim().min(2, "Item name must be at least 2 characters.").max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(5, "Please describe the item (at least 5 characters).").max(1500),
  color: z.string().trim().min(2, "Please specify the primary color.").max(60),
  last_seen_location: z.string().trim().min(2, "Please enter the last seen location.").max(160),
  date_lost: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid date."),
  image_url: z.string().trim().max(500).optional().default(""),
  additional_details: z.string().trim().max(1000).optional().default(""),
});

export const foundItemSchema = z.object({
  item_name: z.string().trim().min(2, "Item name must be at least 2 characters.").max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(5, "Please describe the item (at least 5 characters).").max(1500),
  color: z.string().trim().min(2, "Please specify the primary color.").max(60),
  found_location: z.string().trim().min(2, "Please enter where the item was found.").max(160),
  date_found: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid date."),
  image_url: z.string().trim().max(500).optional().default(""),
  additional_information: z.string().trim().max(1000).optional().default(""),
});

export const claimCreateSchema = z.object({
  item_type: z.enum(["lost", "found"]),
  item_id: z.string().min(1, "Item reference is required."),
  identifying_mark: z.string().trim().min(3, "Please describe a unique mark, serial, or sticker.").max(500),
  contents_or_detail: z.string().trim().min(3, "Please describe inner contents or a private detail.").max(500),
  exact_time_or_context: z.string().trim().min(3, "Please share when/how it was lost or found.").max(500),
  proof_description: z.string().trim().min(5, "Please summarize why this item belongs to you or matches.").max(1000),
  contact_note: z.string().trim().max(300).optional().default(""),
});

export const claimReviewSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reviewer_note: z.string().trim().max(500).optional().default(""),
});

export const safeInquirySchema = z.object({
  item_type: z.enum(["lost", "found"]),
  item_id: z.string().min(1),
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(600),
});
