-- =====================================================================
--  মাই অ্যাকাউন্ট (My Account) অ্যাপ — গোপনীয়তা (একবার Run করলেই হবে)
--  Supabase → SQL Editor → New query → এই লেখা পেস্ট → Run
--
--  কেন: mw_records টেবিল সব অ্যাপের, আর এমনিতে যেকোনো active ইউজার সব রেকর্ড পড়তে পারে।
--  এটা চালালে "মাই অ্যাকাউন্ট" অ্যাপের ডাটা শুধু যে লিখেছে সে-ই দেখতে / বদলাতে / মুছতে পারবে।
--  অন্য অ্যাপ (My Doc ইত্যাদি) আগের মতোই চলবে। নতুন টেবিল লাগে না।
--  schema.sql আবার Run করলেও এগুলো মুছে যায় না। বারবার Run করলেও সমস্যা নেই।
-- =====================================================================

drop policy if exists "hisab private" on public.mw_records;
create policy "hisab private" on public.mw_records
  as restrictive for all to authenticated
  using (app <> 'hisab' or created_by = auth.uid())
  with check (app <> 'hisab' or created_by is null or created_by = auth.uid());

-- অ্যাক্টিভিটি লগেও হিসাবের লেনদেন অন্য কেউ দেখবে না
drop policy if exists "hisab private activity" on public.mw_activity;
create policy "hisab private activity" on public.mw_activity
  as restrictive for select to authenticated
  using (app is distinct from 'hisab' or user_id = auth.uid());
