
BEGIN;

-- Enable UUID generation extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Helper function for updated_at timestamps
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 2. Profiles Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL CHECK (char_length(full_name) >= 2),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  campus_affiliation TEXT NOT NULL DEFAULT 'student'
    CHECK (campus_affiliation IN ('student', 'faculty', 'staff', 'visitor')),
  department TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  hide_contact_publicly BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Automatically create profile row on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, campus_affiliation, department)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'campus_affiliation', 'student'),
    COALESCE(NEW.raw_user_meta_data->>'department', '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper function to check admin role safely in RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ------------------------------------------------------------------------------
-- 3. Lost Items Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lost_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL CHECK (char_length(item_name) >= 2),
  category TEXT NOT NULL CHECK (category IN (
    'Electronics', 'ID Cards', 'Books', 'Bags', 'Accessories',
    'Clothing', 'Keys', 'Water Bottles', 'Documents', 'Other'
  )),
  description TEXT NOT NULL CHECK (char_length(description) >= 5),
  color TEXT NOT NULL,
  last_seen_location TEXT NOT NULL,
  date_lost DATE NOT NULL,
  image_url TEXT DEFAULT '',
  additional_details TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'matched', 'recovered', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lost_items_user_id
  ON public.lost_items(user_id);
CREATE INDEX IF NOT EXISTS idx_lost_items_category
  ON public.lost_items(category);
CREATE INDEX IF NOT EXISTS idx_lost_items_status
  ON public.lost_items(status);
CREATE INDEX IF NOT EXISTS idx_lost_items_date_lost
  ON public.lost_items(date_lost DESC);

DROP TRIGGER IF EXISTS set_lost_items_updated_at ON public.lost_items;
CREATE TRIGGER set_lost_items_updated_at
  BEFORE UPDATE ON public.lost_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Found Items Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.found_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL CHECK (char_length(item_name) >= 2),
  category TEXT NOT NULL CHECK (category IN (
    'Electronics', 'ID Cards', 'Books', 'Bags', 'Accessories',
    'Clothing', 'Keys', 'Water Bottles', 'Documents', 'Other'
  )),
  description TEXT NOT NULL CHECK (char_length(description) >= 5),
  color TEXT NOT NULL,
  found_location TEXT NOT NULL,
  date_found DATE NOT NULL,
  image_url TEXT DEFAULT '',
  additional_information TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'matched', 'recovered', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_found_items_user_id
  ON public.found_items(user_id);
CREATE INDEX IF NOT EXISTS idx_found_items_category
  ON public.found_items(category);
CREATE INDEX IF NOT EXISTS idx_found_items_status
  ON public.found_items(status);
CREATE INDEX IF NOT EXISTS idx_found_items_date_found
  ON public.found_items(date_found DESC);

DROP TRIGGER IF EXISTS set_found_items_updated_at ON public.found_items;
CREATE TRIGGER set_found_items_updated_at
  BEFORE UPDATE ON public.found_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Claims Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claimant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
  lost_item_id UUID REFERENCES public.lost_items(id) ON DELETE SET NULL,
  found_item_id UUID REFERENCES public.found_items(id) ON DELETE SET NULL,
  target_owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  verification_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  proof_description TEXT NOT NULL CHECK (char_length(proof_description) >= 5),
  contact_note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_note TEXT DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT claim_target_present CHECK (
    (item_type = 'found' AND found_item_id IS NOT NULL)
    OR
    (item_type = 'lost' AND lost_item_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_claims_claimant_id
  ON public.claims(claimant_id);
CREATE INDEX IF NOT EXISTS idx_claims_target_owner_id
  ON public.claims(target_owner_id);
CREATE INDEX IF NOT EXISTS idx_claims_status
  ON public.claims(status);

DROP TRIGGER IF EXISTS set_claims_updated_at ON public.claims;
CREATE TRIGGER set_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 6. Notifications Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN (
    'match', 'claim_new', 'claim_approved', 'claim_rejected',
    'item_recovered', 'inquiry', 'system'
  )),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id
  ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON public.notifications(user_id, is_read);

-- ------------------------------------------------------------------------------
-- 7. Safe Inquiries Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.safe_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('lost', 'found')),
  item_id UUID NOT NULL,
  message TEXT NOT NULL CHECK (char_length(message) >= 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.found_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safe_inquiries ENABLE ROW LEVEL SECURITY;

-- Drop policies first so they can be recreated on reruns
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

DROP POLICY IF EXISTS "Anyone can view lost items" ON public.lost_items;
DROP POLICY IF EXISTS "Authenticated users can insert lost items" ON public.lost_items;
DROP POLICY IF EXISTS "Owners and admins can update lost items" ON public.lost_items;
DROP POLICY IF EXISTS "Owners and admins can delete lost items" ON public.lost_items;

DROP POLICY IF EXISTS "Anyone can view found items" ON public.found_items;
DROP POLICY IF EXISTS "Authenticated users can insert found items" ON public.found_items;
DROP POLICY IF EXISTS "Owners and admins can update found items" ON public.found_items;
DROP POLICY IF EXISTS "Owners and admins can delete found items" ON public.found_items;

DROP POLICY IF EXISTS "Claim participants and admins can view claims" ON public.claims;
DROP POLICY IF EXISTS "Authenticated users can submit claims" ON public.claims;
DROP POLICY IF EXISTS "Item owners and admins can review claims" ON public.claims;

DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;

DROP POLICY IF EXISTS "Inquiry participants view inquiries" ON public.safe_inquiries;
DROP POLICY IF EXISTS "Authenticated users send inquiries" ON public.safe_inquiries;

-- Profiles: users read/update own profile; admins read/update all
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (auth.uid() = id AND role = (
      SELECT role
      FROM public.profiles
      WHERE id = auth.uid()
    ))
    OR public.is_admin()
  );

-- Lost Items
CREATE POLICY "Anyone can view lost items" ON public.lost_items
  FOR SELECT
  USING (TRUE);

CREATE POLICY "Authenticated users can insert lost items" ON public.lost_items
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners and admins can update lost items" ON public.lost_items
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Owners and admins can delete lost items" ON public.lost_items
  FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- Found Items
CREATE POLICY "Anyone can view found items" ON public.found_items
  FOR SELECT
  USING (TRUE);

CREATE POLICY "Authenticated users can insert found items" ON public.found_items
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners and admins can update found items" ON public.found_items
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Owners and admins can delete found items" ON public.found_items
  FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- Claims
CREATE POLICY "Claim participants and admins can view claims" ON public.claims
  FOR SELECT
  USING (
    auth.uid() = claimant_id
    OR auth.uid() = target_owner_id
    OR public.is_admin()
  );

CREATE POLICY "Authenticated users can submit claims" ON public.claims
  FOR INSERT
  WITH CHECK (auth.uid() = claimant_id);

CREATE POLICY "Item owners and admins can review claims" ON public.claims
  FOR UPDATE
  USING (auth.uid() = target_owner_id OR public.is_admin());

-- Notifications
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users mark own notifications read" ON public.notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Safe inquiries
CREATE POLICY "Inquiry participants view inquiries" ON public.safe_inquiries
  FOR SELECT
  USING (
    auth.uid() = sender_id
    OR auth.uid() = recipient_id
    OR public.is_admin()
  );

CREATE POLICY "Authenticated users send inquiries" ON public.safe_inquiries
  FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

-- ------------------------------------------------------------------------------
-- 9. Supabase Storage Bucket for Item Images
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
VALUES (
  'item-images',
  'item-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read access for item images"
  ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload item images"
  ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own item images"
  ON storage.objects;

CREATE POLICY "Public read access for item images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'item-images');

CREATE POLICY "Authenticated users can upload item images"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'item-images'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Users can delete own item images"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'item-images'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_admin()
    )
  );

COMMIT;




















