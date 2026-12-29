-- Align plan defaults with published prices and allow independent annual pricing.
-- Replaces the old annual = monthly * 10 constraint, trigger and admin assumption.

drop trigger if exists plans_set_annual on public.plans;
drop function if exists public.plans_annual_price();
alter table public.plans drop constraint if exists plans_annual_ten_x;

update public.plans
set monthly_price_cents = 0,
    annual_price_cents = 0,
    paystack_plan_monthly_code = null,
    paystack_plan_annual_code = null,
    updated_at = now()
where code = 'basic';

update public.plans
set monthly_price_cents = 460,
    annual_price_cents = 4584,
    paystack_plan_monthly_code = null,
    paystack_plan_annual_code = null,
    updated_at = now()
where code = 'pro';

update public.plans
set monthly_price_cents = 1076,
    annual_price_cents = 10740,
    paystack_plan_monthly_code = null,
    paystack_plan_annual_code = null,
    updated_at = now()
where code = 'plus';

notify pgrst, 'reload schema';
