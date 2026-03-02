-- Allow admins to delete profiles
CREATE POLICY "Admins can delete profiles"
ON public.profiles FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to delete from auth-related tables (reviews by user)
-- Reviews already have admin ALL policy

-- Allow admins to delete reservations (already covered by ALL policy)
-- Allow admins to delete payments (already covered by ALL policy)