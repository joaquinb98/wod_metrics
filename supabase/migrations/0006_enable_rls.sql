-- Task A7: enable RLS on all user-facing data tables.

alter table exercise enable row level security;
alter table "session" enable row level security;
alter table "set" enable row level security;
alter table pr_log enable row level security;
