begin;

-- Password reset (specs/004, data-model.md).

alter table internal.auth_attempt drop constraint auth_attempt_kind_check;
alter table internal.auth_attempt add constraint auth_attempt_kind_check
  check (kind in ('sign_in', 'sign_up', 'confirmation_email', 'reset_address', 'reset_source'));

-- A keyed hash of the address alone, so a completed reset can end the wait of that
-- address from every source. Only set for sign-in attempts.
alter table internal.auth_attempt add column address_hash bytea;
create index auth_attempt_address_idx on internal.auth_attempt (address_hash)
  where address_hash is not null;

-- FR-007. In the transaction that saves the new password, so no old session can outlive it.
create function internal.end_sessions_on_password_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from internal.session_activity where user_id = new.id;
  return new;
end;
$$;

revoke all on function internal.end_sessions_on_password_change()
  from public, anon, authenticated, service_role;

create trigger end_sessions_on_password_change
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function internal.end_sessions_on_password_change();

commit;
