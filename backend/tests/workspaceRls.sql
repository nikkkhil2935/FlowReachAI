\set ON_ERROR_STOP on
-- Local disposable PostgreSQL fixture; emulates the relevant Supabase roles.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
INSERT INTO auth.users VALUES ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
CREATE TABLE public.leads(id integer PRIMARY KEY, name text);
INSERT INTO public.leads VALUES (1,'existing');
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO anon, authenticated, service_role;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
-- Simulate a previously unsafe permissive policy.
CREATE POLICY old_public_access ON public.leads FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE TABLE public.ai_chat_messages(id integer PRIMARY KEY);
CREATE TABLE public.follow_up_sequences(id integer PRIMARY KEY);
CREATE TABLE public.outbound_webhooks(id integer PRIMARY KEY);
CREATE TABLE public.team_activity(id integer PRIMARY KEY);
CREATE TABLE public.profiles(id integer PRIMARY KEY);
CREATE TABLE public.email_templates(id integer PRIMARY KEY);
\ir ../migrations/002_workspace_rls.sql
DO $coverage$
DECLARE n text;
BEGIN
  FOREACH n IN ARRAY ARRAY['ai_chat_messages','follow_up_sequences','outbound_webhooks','team_activity','profiles','email_templates']
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace ns ON c.relnamespace=ns.oid WHERE ns.nspname='public' AND c.relname=n AND c.relrowsecurity) THEN RAISE EXCEPTION 'RLS missing on %', n; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename=n AND policyname='flowreach_operator_guard' AND permissive='RESTRICTIVE') THEN RAISE EXCEPTION 'Guard missing on %', n; END IF;
  END LOOP;
END $coverage$;
INSERT INTO flowreach_private.workspace_operators VALUES ('11111111-1111-1111-1111-111111111111');

SET ROLE anon;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.leads) THEN RAISE EXCEPTION 'anon read bypass'; END IF;
  BEGIN
    INSERT INTO public.leads VALUES (2,'forbidden');
    RAISE EXCEPTION 'anon insert bypass';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.leads) THEN RAISE EXCEPTION 'unapproved read bypass'; END IF;
  UPDATE public.leads SET name='forbidden' WHERE id=1;
  IF FOUND THEN RAISE EXCEPTION 'unapproved update bypass'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
DO $$ BEGIN
  IF (SELECT count(*) FROM public.leads) <> 1 THEN RAISE EXCEPTION 'approved operator cannot read'; END IF;
  INSERT INTO public.leads VALUES (3,'allowed');
END $$;
RESET ROLE;
SET ROLE service_role;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.leads) <> 2 THEN RAISE EXCEPTION 'service role blocked'; END IF;
END $$;
RESET ROLE;
