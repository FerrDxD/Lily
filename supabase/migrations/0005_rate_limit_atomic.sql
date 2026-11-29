-- M5: Fungsi PostgreSQL untuk rate limit increment atomik.
--
-- Tanpa fungsi ini, consumeQuota melakukan read-modify-write yang rentan
-- race condition: dua request concurrent dapat membaca count yang sama,
-- keduanya menulis count+1, dan keduanya melewati pengecekan batas.
--
-- Fungsi ini melakukan INSERT ... ON CONFLICT DO UPDATE SET count = count + 1
-- secara atomik di level PostgreSQL, sehingga tidak ada jendela race condition.

create or replace function increment_rate_limit(
  p_key text,
  p_window_start timestamptz,
  p_max int
) returns boolean as $$
declare
  v_count int;
begin
  insert into rate_limits (key, window_start, count)
  values (p_key, p_window_start, 1)
  on conflict (key, window_start)
  do update set count = rate_limits.count + 1
  returning count into v_count;

  return v_count <= p_max;
end;
$$ language plpgsql;