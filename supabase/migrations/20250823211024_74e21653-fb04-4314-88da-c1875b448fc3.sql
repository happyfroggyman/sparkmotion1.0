-- Add foreign key constraint between group_members and users
ALTER TABLE public.group_members
ADD CONSTRAINT fk_group_members_user
FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;