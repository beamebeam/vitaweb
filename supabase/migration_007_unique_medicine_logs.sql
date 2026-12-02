-- Prevent more than one consumption log for the same medicine and date.
with duplicates as (
  select ctid,
         row_number() over (
           partition by medicine_id, date
           order by created_at asc nulls first, ctid
         ) as row_number
  from medicine_logs
)
delete from medicine_logs
where ctid in (select ctid from duplicates where row_number > 1);

create unique index if not exists medicine_logs_medicine_date_key
  on medicine_logs (medicine_id, date);
