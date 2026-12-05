-- Burza kamionů. Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.

-- Role přihlášeného uživatele. Admina nastavuje scripts/make-admin.mjs.
CREATE TABLE profiles (
  user_id text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('admin', 'shipper', 'carrier')),
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Číselník měst se souřadnicemi (data v 002_cities.sql); vzdálenosti se počítají vzdušnou čarou × 1,3.
CREATE TABLE cities (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  country text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL
);

-- Firma odesílatele nebo dopravce. Na burze se objeví až po schválení adminem (verified).
CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('shipper', 'carrier')),
  name text NOT NULL,
  ico text NOT NULL,
  contact_name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  city text NOT NULL,
  fleet_count integer,
  fleet_types text NOT NULL DEFAULT '',
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Náklad odesílatele. price NULL = cena dohodou.
CREATE TABLE loads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipper_id uuid NOT NULL REFERENCES companies(id),
  from_city_id integer NOT NULL REFERENCES cities(id),
  to_city_id integer NOT NULL REFERENCES cities(id),
  load_date date NOT NULL,
  flex_days integer NOT NULL DEFAULT 0,
  cargo text NOT NULL,
  weight_t numeric(6, 2) NOT NULL,
  ldm numeric(5, 2),
  pallets integer,
  trailer_type text NOT NULL CHECK (trailer_type IN ('plachta', 'skrin', 'chladirensky', 'sklapec', 'jiny')),
  adr boolean NOT NULL DEFAULT false,
  price integer,
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reserved', 'done', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX loads_status_date ON loads (status, load_date);

-- Volný kamion dopravce (zpáteční trasa).
CREATE TABLE trucks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  carrier_id uuid NOT NULL REFERENCES companies(id),
  from_city_id integer NOT NULL REFERENCES cities(id),
  to_city_id integer NOT NULL REFERENCES cities(id),
  date date NOT NULL,
  trailer_type text NOT NULL CHECK (trailer_type IN ('plachta', 'skrin', 'chladirensky', 'sklapec', 'jiny')),
  capacity_t numeric(6, 2) NOT NULL,
  ldm numeric(5, 2),
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- „Mám zájem“ dopravce o náklad (+ zpráva a případná protinabídka ceny).
CREATE TABLE interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  load_id uuid NOT NULL REFERENCES loads(id),
  carrier_id uuid NOT NULL REFERENCES companies(id),
  message text NOT NULL DEFAULT '',
  price_counter integer,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (load_id, carrier_id)
);
-- Pojistka: náklad má nejvýš jednu aktivní rezervaci (přijatý zájem).
CREATE UNIQUE INDEX interests_one_accepted ON interests (load_id) WHERE status = 'accepted';

-- Hodnocení po dokončené přepravě: palec nahoru/dolů + komentář, každá strana jednou.
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  load_id uuid NOT NULL REFERENCES loads(id),
  author_id uuid NOT NULL REFERENCES companies(id),
  target_id uuid NOT NULL REFERENCES companies(id),
  positive boolean NOT NULL,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (load_id, author_id)
);
