-- 18 LA / NELA venues across the 8 tracked neighborhoods, plus tonight's seeded events.
-- Safe to re-run: clears prior seed rows first.

delete from public.events where source = 'seed';
delete from public.venues where name in (
  'Lodge Room', 'Gold Line', 'The Hermosillo',
  'Permanent Records Roadhouse', 'Verdugo Bar',
  'The Wire', 'Toma Cypress',
  'The York', 'Colombo''s',
  'The Satellite', 'El Cid', 'Akbar',
  'The Echo', 'The Semi-Tropic',
  'Perch DTLA', 'Break Room 86',
  'Angel City Brewery', 'Bar Clacson'
);

insert into public.venues (name, neighborhood, address, lat, lng, hours, cover, tags, approved)
values
  -- Highland Park
  ('Lodge Room', 'Highland Park', '104 N Ave 56, Los Angeles', 34.1101, -118.1958, '8PM – 2AM', '$18', array['Live Music', '21+'], true),
  ('Gold Line', 'Highland Park', '1810 N Broadway, Los Angeles', 34.0813, -118.2115, '6PM – 2AM', 'Free b4 11', array['DJ Sets', 'Patio'], true),
  ('The Hermosillo', 'Highland Park', '5630 N Figueroa St, Los Angeles', 34.1130, -118.1928, '4PM – 2AM', 'No cover', array['Cocktails', 'Patio'], true),

  -- Glassell Park
  ('Permanent Records Roadhouse', 'Glassell Park', '1906 Cypress Ave, Los Angeles', 34.1075, -118.2412, '5PM – 2AM', 'No cover', array['DJ Sets', 'Vinyl'], true),
  ('Verdugo Bar', 'Glassell Park', '3408 Verdugo Rd, Los Angeles', 34.1198, -118.2493, 'Closed Mon', '—', array['Dive Bar'], true),

  -- Cypress Park
  ('The Wire', 'Cypress Park', '2130 Marion Ave, Los Angeles', 34.0937, -118.2274, '5PM – 2AM', 'No cover', array['Dive Bar'], true),
  ('Toma Cypress', 'Cypress Park', '2601 Pasadena Ave, Los Angeles', 34.0919, -118.2238, '6PM – 1AM', '$10', array['Cocktails', 'DJ Sets'], true),

  -- Eagle Rock
  ('The York', 'Eagle Rock', '5018 York Blvd, Los Angeles', 34.1219, -118.2005, '11AM – 2AM', 'No cover', array['Gastropub', 'Patio'], true),
  ('Colombo''s', 'Eagle Rock', '1833 Colorado Blvd, Los Angeles', 34.1401, -118.2076, '5PM – 12AM', 'No cover', array['Dive Bar', 'Old School'], true),

  -- Silver Lake
  ('The Satellite', 'Silver Lake', '1717 Silver Lake Blvd, Los Angeles', 34.0819, -118.2707, '8PM – 2AM', '$12', array['Live Music', '21+'], true),
  ('El Cid', 'Silver Lake', '4212 Sunset Blvd, Los Angeles', 34.0908, -118.2717, '6PM – 2AM', '$15', array['Live Music', 'Flamenco'], true),
  ('Akbar', 'Silver Lake', '4356 Sunset Blvd, Los Angeles', 34.0917, -118.2749, '7PM – 2AM', 'No cover', array['DJ Sets', 'LGBTQ+'], true),

  -- Echo Park
  ('The Echo', 'Echo Park', '1822 Sunset Blvd, Los Angeles', 34.0776, -118.2604, '8PM – 2AM', '$15', array['Live Music', 'DJ Sets'], true),
  ('The Semi-Tropic', 'Echo Park', '1508 Mission Rd, Los Angeles', 34.0679, -118.2166, '5PM – 2AM', 'No cover', array['Cocktails', 'Patio'], true),

  -- DTLA
  ('Perch DTLA', 'DTLA', '448 S Hill St, Los Angeles', 34.0491, -118.2506, '4PM – 1:30AM', 'No cover', array['Rooftop', 'Cocktails'], true),
  ('Break Room 86', 'DTLA', '110 E 9th St, Los Angeles', 34.0392, -118.2555, '9PM – 2AM', '$10', array['DJ Sets', 'Dive Bar'], true),

  -- Arts District
  ('Angel City Brewery', 'Arts District', '216 S Alameda St, Los Angeles', 34.0409, -118.2350, '12PM – 11PM', 'No cover', array['Brewery', 'Patio'], true),
  ('Bar Clacson', 'Arts District', '509 S Mateo St, Los Angeles', 34.0357, -118.2313, '5PM – 12AM', 'No cover', array['Cocktails', 'Wine'], true);

-- Tonight's lineup for a handful of spots (LA "today"), the rest have none posted yet.
insert into public.events (venue_id, event_date, title, description, start_time, cover, source)
select id, (now() at time zone 'America/Los_Angeles')::date, t.title, t.description, t.start_time, t.cover, 'seed'
from (
  values
    ('Lodge Room', 'Okonski + The Mendir Fellowship', 'Doors 8pm', '8:00 PM', '$18'),
    ('Gold Line', 'Cumbia Night w/ DJ Chuey', 'Free before 11', '10:00 PM', 'Free b4 11'),
    ('The Satellite', 'Slow Fiction (record release)', 'Doors 8pm', '8:00 PM', '$12'),
    ('The Echo', 'Echo Park Rising Warmup Set', 'Local lineup, 4 bands', '9:00 PM', '$15'),
    ('Verdugo Bar', 'Trivia Night', 'Teams of up to 6', '7:30 PM', '—'),
    ('Break Room 86', 'DJ Two Fresh', 'Late set, 21+', '10:30 PM', '$10')
) as t(venue_name, title, description, start_time, cover)
join public.venues v on v.name = t.venue_name;
