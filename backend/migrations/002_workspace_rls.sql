-- Apply as the database owner in a staging Supabase project first.
-- Shared operator workspace: not tenant isolation. Never insert users automatically.
BEGIN;
CREATE SCHEMA IF NOT EXISTS flowreach_private;
REVOKE ALL ON SCHEMA flowreach_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS flowreach_private.workspace_operators (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
REVOKE ALL ON flowreach_private.workspace_operators FROM PUBLIC, anon, authenticated;
ALTER TABLE flowreach_private.workspace_operators ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION flowreach_private.is_operator()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (
  SELECT 1 FROM flowreach_private.workspace_operators WHERE user_id = auth.uid()
) $$;
REVOKE ALL ON FUNCTION flowreach_private.is_operator() FROM PUBLIC;
GRANT USAGE ON SCHEMA flowreach_private TO authenticated, anon;
GRANT EXECUTE ON FUNCTION flowreach_private.is_operator() TO authenticated, anon;
-- Restrictive policy also constrains pre-existing permissive policies.
-- Scope to confirmed application tables, skipping optional missing tables.
DO $migration$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['leads','workflows','executions','messages','credentials','blacklist','channel_accounts','inbound_messages','daily_send_counts','ai_conversations','ai_messages','templates','ab_tests','sequences','team_members','webhooks','booking_links','crm_integrations','export_history','email_events','follow_up_sequences','outbound_webhooks','team_activity','ai_chat_messages','profiles','email_templates']
  LOOP
    IF to_regclass(format('public.%I', name)) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', name);
    EXECUTE format('DROP POLICY IF EXISTS flowreach_operator_guard ON public.%I', name);
    EXECUTE format('CREATE POLICY flowreach_operator_guard ON public.%I AS RESTRICTIVE FOR ALL TO PUBLIC USING (flowreach_private.is_operator()) WITH CHECK (flowreach_private.is_operator())', name);
    EXECUTE format('DROP POLICY IF EXISTS flowreach_operator_access ON public.%I', name);
    EXECUTE format('CREATE POLICY flowreach_operator_access ON public.%I FOR ALL TO authenticated USING (flowreach_private.is_operator()) WITH CHECK (flowreach_private.is_operator())', name);
  END LOOP;
END
$migration$;
COMMIT;
