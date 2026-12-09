-- Zpětná vazba z appky (tlačítko „Zpětná vazba“ a krátké otázky ve správnou chvíli).
-- Zároveň se zakládá issue v soukromém repu zpětné vazby (FEEDBACK_GITHUB_REPO), pokud je nastavený token.
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('bug', 'idea', 'impression', 'answer', 'route_request')),
  message text NOT NULL DEFAULT '',
  question text,              -- u odpovědi na otázku její znění
  thumbs_up boolean,          -- palec nahoru / dolů u otázky
  who text,                   -- nepovinné „Kdo jste“ (demo účet je sdílený)
  ref text,                   -- ?od=jmeno z odkazu pro konkrétního člověka (cookie)
  page_url text,
  app_version text,
  user_id text,
  user_email text,
  role text,                  -- admin / shipper / carrier / NULL = nepřihlášený
  user_agent text,
  viewport text,
  last_error text,
  github_issue_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feedback_created_idx ON feedback (created_at DESC);

-- Uložená poptávka po trase: dopravce s prázdným výsledkem hledání řekne, jakou trasu a termín hledá.
CREATE TABLE route_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  company_id uuid REFERENCES companies(id),
  role text,
  from_city text NOT NULL DEFAULT '',
  from_radius integer,
  to_city text NOT NULL DEFAULT '',
  to_radius integer,
  date date,
  trailer_type text,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX route_requests_user_idx ON route_requests (user_id, created_at DESC);
