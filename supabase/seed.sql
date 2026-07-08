-- Optional seed: adds sample schools for each region
-- Run after: supabase db reset

insert into public.schools (name, code, region_id, type, ownership, capacity_default, is_boarding)
select
  s.name, s.code,
  r.id as region_id,
  s.type::public.school_type,
  s.ownership::public.school_ownership,
  s.capacity,
  s.boarding
from (values
  ('Mbabane Central High',   'S0001', 'HHO', 'senior_secondary', 'government', 120, false),
  ('Waterford Kamhlaba',     'S0002', 'HHO', 'combined',         'private',    200, true),
  ('St. Marks High',         'S0003', 'HHO', 'senior_secondary', 'mission',    150, false),
  ('Sifundzani High',        'S0004', 'HHO', 'senior_secondary', 'government', 100, false),
  ('Manzini Central',        'S0005', 'MAN', 'senior_secondary', 'government', 130, false),
  ('St. Michael''s High',    'S0006', 'MAN', 'combined',         'mission',    180, true),
  ('Salesian Secondary',     'S0007', 'MAN', 'senior_secondary', 'mission',    120, false),
  ('Manzini Nazarene',       'S0008', 'MAN', 'senior_secondary', 'mission',    100, false),
  ('Siteki Central',         'S0009', 'LUB', 'senior_secondary', 'government', 110, false),
  ('Lomahasha High',         'S0010', 'LUB', 'senior_secondary', 'government',  90, false),
  ('Nhlangano Central',      'S0011', 'SHI', 'senior_secondary', 'government', 120, false),
  ('Hlatikulu High',         'S0012', 'SHI', 'combined',         'government', 100, true)
) as s(name, code, region_code, type, ownership, capacity, boarding)
join public.regions r on r.code = s.region_code
on conflict (code) do nothing;

-- Add capacities for active academic year
insert into public.school_capacities (school_id, academic_year_id, total_capacity, reserved_seats)
select
  sc.id,
  ay.id,
  sc.capacity_default,
  floor(sc.capacity_default * 0.05)::int  -- 5% reserved
from public.schools sc
cross join public.academic_years ay
where ay.is_active = true
on conflict (school_id, academic_year_id) do nothing;
