-- Revocar ejecución directa por `anon` (y por `authenticated` en la función trigger)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_household_member(uuid) from public, anon;
revoke execute on function public.create_household(text) from public, anon;
revoke execute on function public.join_household(text) from public, anon;

grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.join_household(text) to authenticated;
