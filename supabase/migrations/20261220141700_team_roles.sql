-- Roles of "N02 / Uživatelé" that the first schema did not have: "Publikující" prepares content and
-- schedules approved posts, "Analytik" only reads plans and results. Their use is in the next
-- migration: a new enum value cannot be used in the transaction that adds it.
alter type public.workspace_role add value if not exists 'publisher';
alter type public.workspace_role add value if not exists 'analyst';
