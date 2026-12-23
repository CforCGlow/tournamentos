-- Production cutover only. Run when all deployed clients use create_paid_tournament.
revoke insert on public.tournaments from public, anon, authenticated;
drop policy if exists tournaments_insert on public.tournaments;
