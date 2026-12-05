-- Fiktivní demo data: 3 odesílatelé, 3 dopravci, 12 nákladů, 5 kamionů (termíny relativně k dnešku).
-- Firmy patří fiktivním uživatelům (seed-*), přihlásit se za ně nejde. Idempotentní (ON CONFLICT DO NOTHING).

INSERT INTO companies (id, user_id, type, name, ico, contact_name, phone, email, city, fleet_count, fleet_types, verified) VALUES
  ('00000000-0000-4000-a000-000000000001', 'seed-shipper-1', 'shipper', 'Stavmat Kladno s.r.o.', '12345678', 'Petr Dvořák', '+420 601 000 001', 'expedice@stavmat-demo.cz', 'Kladno', NULL, '', true),
  ('00000000-0000-4000-a000-000000000002', 'seed-shipper-2', 'shipper', 'Pivovar Hořec a.s.', '23456789', 'Jana Malá', '+420 601 000 002', 'logistika@horec-demo.cz', 'Plzeň', NULL, '', true),
  ('00000000-0000-4000-a000-000000000003', 'seed-shipper-3', 'shipper', 'Moravská pekárna s.r.o.', '34567890', 'Karel Šťastný', '+420 601 000 003', 'doprava@pekarna-demo.cz', 'Olomouc', NULL, '', true),
  ('00000000-0000-4000-a000-000000000004', 'seed-carrier-1', 'carrier', 'Rychlá kola s.r.o.', '45678901', 'Martin Veselý', '+420 602 000 004', 'dispecink@rychlakola-demo.cz', 'Praha', 12, '8× plachta, 4× skříň', true),
  ('00000000-0000-4000-a000-000000000005', 'seed-carrier-2', 'carrier', 'Frigo Trans Brno', '56789012', 'Lucie Horáková', '+420 602 000 005', 'dispecink@frigotrans-demo.cz', 'Brno', 6, '6× chladírenský', true),
  ('00000000-0000-4000-a000-000000000006', 'seed-carrier-3', 'carrier', 'Ostravská doprava v.o.s.', '67890123', 'Tomáš Král', '+420 602 000 006', 'dispecink@ostravska-demo.cz', 'Ostrava', 4, '3× sklápěč, 1× plachta', true)
ON CONFLICT DO NOTHING;

INSERT INTO loads (id, shipper_id, from_city_id, to_city_id, load_date, flex_days, cargo, weight_t, ldm, pallets, trailer_type, adr, price, note, status)
SELECT v.id::uuid, v.shipper::uuid, f.id, t.id, current_date + v.d, v.flex, v.cargo, v.w, v.ldm, v.pal, v.trailer, v.adr, v.price, v.note, v.status
FROM (VALUES
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000001', 'Kladno', 'Mnichov', 3, 1, 'Sádrokartonové desky', 22.0, 13.6, 33, 'plachta', false, 19500, 'Boční nakládka', 'open'),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000001', 'Kladno', 'Vídeň', 5, 2, 'Dlažba na paletách', 18.5, 9.6, 24, 'plachta', false, 14000, '', 'open'),
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-000000000001', 'Beroun', 'Norimberk', 4, 0, 'Vápno v pytlích', 24.0, 13.6, 30, 'plachta', false, NULL, 'Cena dohodou', 'open'),
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-000000000002', 'Plzeň', 'Mnichov', 3, 1, 'Sudové pivo', 16.0, 8.0, 20, 'chladirensky', false, 15500, 'Teplota 4–8 °C', 'open'),
  ('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-000000000002', 'Plzeň', 'Hamburk', 6, 2, 'Lahvové pivo', 20.0, 13.6, 33, 'skrin', false, 32000, '', 'open'),
  ('00000000-0000-4000-b000-000000000006', '00000000-0000-4000-a000-000000000002', 'Rokycany', 'Řezno', 3, 1, 'Prázdné sudy', 6.0, 7.2, 18, 'plachta', false, 7500, '', 'open'),
  ('00000000-0000-4000-b000-000000000007', '00000000-0000-4000-a000-000000000003', 'Olomouc', 'Bratislava', 2, 0, 'Mražené pečivo', 12.0, 13.6, 33, 'chladirensky', false, 12000, '-18 °C', 'open'),
  ('00000000-0000-4000-b000-000000000008', '00000000-0000-4000-a000-000000000003', 'Přerov', 'Krakov', 4, 1, 'Mouka v big bagech', 24.0, 13.6, 26, 'plachta', false, 16000, '', 'open'),
  ('00000000-0000-4000-b000-000000000009', '00000000-0000-4000-a000-000000000003', 'Olomouc', 'Praha', 1, 0, 'Pečivo', 8.0, 6.0, 15, 'skrin', false, 9000, '', 'open'),
  ('00000000-0000-4000-b000-000000000010', '00000000-0000-4000-a000-000000000001', 'Praha', 'Lipsko', 7, 2, 'Barvy a laky', 10.0, 6.0, 16, 'plachta', true, 13500, 'ADR 3', 'open'),
  ('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000002', 'Plzeň', 'Linec', -10, 0, 'Sladovnický ječmen', 25.0, NULL, NULL, 'sklapec', false, 11000, '', 'done'),
  ('00000000-0000-4000-b000-000000000012', '00000000-0000-4000-a000-000000000003', 'Olomouc', 'Žilina', -3, 0, 'Pečivo', 9.0, 7.0, 18, 'skrin', false, 8000, 'Stará nabídka – expiruje', 'open')
) AS v(id, shipper, f, t, d, flex, cargo, w, ldm, pal, trailer, adr, price, note, status)
JOIN cities f ON f.name = v.f
JOIN cities t ON t.name = v.t
ON CONFLICT DO NOTHING;

INSERT INTO trucks (id, carrier_id, from_city_id, to_city_id, date, trailer_type, capacity_t, ldm, note, status)
SELECT v.id::uuid, v.carrier::uuid, f.id, t.id, current_date + v.d, v.trailer, v.cap, v.ldm, v.note, 'active'
FROM (VALUES
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-a000-000000000004', 'Praha', 'Mnichov', 3, 'plachta', 24.0, 13.6, 'Zpáteční cesta do Bavorska'),
  ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-a000-000000000004', 'Praha', 'Hamburk', 6, 'skrin', 22.0, 13.6, ''),
  ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-a000-000000000005', 'Brno', 'Bratislava', 2, 'chladirensky', 18.0, 13.6, ''),
  ('00000000-0000-4000-c000-000000000004', '00000000-0000-4000-a000-000000000006', 'Ostrava', 'Krakov', 4, 'plachta', 24.0, 13.6, 'Volno celý vůz'),
  ('00000000-0000-4000-c000-000000000005', '00000000-0000-4000-a000-000000000006', 'Ostrava', 'Vídeň', 5, 'sklapec', 25.0, NULL, '')
) AS v(id, carrier, f, t, d, trailer, cap, ldm, note)
JOIN cities f ON f.name = v.f
JOIN cities t ON t.name = v.t
ON CONFLICT DO NOTHING;

-- Jedna dokončená přeprava s hodnocením (historie a důvěra).
INSERT INTO interests (id, load_id, carrier_id, message, price_counter, status) VALUES
  ('00000000-0000-4000-d000-000000000001', '00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000006', 'Sklápěč volný, naložíme ráno.', NULL, 'accepted'),
  ('00000000-0000-4000-d000-000000000002', '00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-000000000005', 'Můžeme i dřív.', 13500, 'pending')
ON CONFLICT DO NOTHING;

INSERT INTO reviews (load_id, author_id, target_id, positive, comment) VALUES
  ('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000002', '00000000-0000-4000-a000-000000000006', true, 'Včas a bez problémů.'),
  ('00000000-0000-4000-b000-000000000011', '00000000-0000-4000-a000-000000000006', '00000000-0000-4000-a000-000000000002', true, 'Rychlá nakládka.')
ON CONFLICT DO NOTHING;
