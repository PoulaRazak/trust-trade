begin;
create table public.left_behind (id integer);
select * from public.table_that_does_not_exist;
commit;
