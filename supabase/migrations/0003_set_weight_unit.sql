-- Task 34.2 follow-up: preserve original set unit (kg/lb) while keeping metrics normalized to kg.

alter table "set"
add column if not exists weight_unit text not null default 'kg';

alter table "set"
drop constraint if exists set_weight_unit_check;

alter table "set"
add constraint set_weight_unit_check check (weight_unit in ('kg', 'lb'));
