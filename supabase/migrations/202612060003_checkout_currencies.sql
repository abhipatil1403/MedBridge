begin;
alter table public.consultation_payments drop constraint if exists consultation_payments_currency_check;
alter table public.consultation_payments add constraint consultation_payments_currency_check check(currency in ('INR','USD','GBP','EUR','AED','SAR','SGD','BDT','KES','NGN','RUB'));
commit;
