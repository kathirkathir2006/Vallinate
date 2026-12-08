-- Run AFTER APPLY_IN_SQL_EDITOR.sql (and after Auth users exist).
-- Idempotent: first signed-in user becomes Vallinate owner + KitchenIQ project member.
-- If organisation already has members, others must use invitations.

\i migrations/20241208000010_ensure_owner_workspace.sql
