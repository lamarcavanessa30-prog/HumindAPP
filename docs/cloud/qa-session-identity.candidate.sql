-- REVIEW CANDIDATE ONLY: dedicated HuMind QA Supabase project, never a shared
-- business database. Do not apply before verifying auth schema and exposure.
-- No data tables, users or grants outside this isolated helper.
begin;
create schema humind_qa_private;
revoke all on schema humind_qa_private from public, anon, authenticated, service_role;
grant usage on schema humind_qa_private to authenticated;

-- Narrow definer exists only for reading caller's auth.sessions row; never
-- expose the private schema through Data API. No dynamic SQL or caller UID.
create function humind_qa_private.session_identity()
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select case when auth.uid() is not null
    and auth.jwt()->>'is_anonymous' = 'false'
    and exists (
      select 1
      from auth.sessions s
      join auth.users u on u.id = s.user_id
      where s.user_id = auth.uid()
        and s.id::text = auth.jwt()->>'session_id'
        and s.created_at > statement_timestamp() - interval '12 hours'
        and (s.not_after is null or s.not_after > statement_timestamp())
        and (u.banned_until is null or u.banned_until <= statement_timestamp())
    )
    then jsonb_build_object('accountId', auth.uid()::text)
    else null end
$$;
revoke all on function humind_qa_private.session_identity() from public, anon, authenticated, service_role;
grant execute on function humind_qa_private.session_identity() to authenticated;

-- Public invoker wrapper only; automatic EXECUTE grants explicitly removed.
create function public.humind_qa_session_identity()
returns jsonb language sql stable security invoker
set search_path = ''
as $$ select humind_qa_private.session_identity() $$;
revoke all on function public.humind_qa_session_identity() from public, anon, authenticated, service_role;
grant execute on function public.humind_qa_session_identity() to authenticated;
commit;
