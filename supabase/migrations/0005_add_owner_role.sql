-- 0005_add_owner_role.sql
-- Add 'owner' to member_role_enum safely
DO $$ BEGIN
  ALTER TYPE member_role_enum ADD VALUE 'owner';
EXCEPTION WHEN duplicate_object THEN NULL; END$$;
