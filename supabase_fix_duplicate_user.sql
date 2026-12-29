-- Fix Duplicate User Registration Error
-- Run this in Supabase SQL Editor to clean up

-- Option 1: Delete specific user (replace with your user ID)
DELETE FROM public.profiles 
WHERE id = '00000000-0000-0000-0000-000000000000';

-- Then go to Authentication → Users in Supabase Dashboard and delete the user
-- OR if you have direct database access:
-- DELETE FROM auth.users WHERE id = '00000000-0000-0000-0000-000000000000';

-- Option 2: Fix the auto-create trigger for future registrations
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, is_admin)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'full_name', 'User'),
    false
  )
  ON CONFLICT (id) DO NOTHING; -- Prevent duplicate errors
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION public.handle_new_user();

-- Verify profiles table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles';

