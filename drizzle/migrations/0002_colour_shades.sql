CREATE TABLE public.colour_shades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  code text NOT NULL CHECK (char_length(code) BETWEEN 1 AND 40),
  hex text NOT NULL CHECK (hex ~ '^#[0-9A-Fa-f]{6}$'),
  family text NOT NULL DEFAULT 'neutral' CHECK (family IN ('white','neutral','grey','black','yellow','orange','red','pink','purple','blue','green','brown')),
  collection text NOT NULL DEFAULT 'RAL Classic' CHECK (char_length(collection) BETWEEN 1 AND 60),
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 400),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (collection, code)
);

GRANT SELECT ON public.colour_shades TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.colour_shades TO authenticated;
GRANT ALL ON public.colour_shades TO service_role;

ALTER TABLE public.colour_shades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active shades are public" ON public.colour_shades FOR SELECT TO anon, authenticated USING (is_active OR public.is_owner());
CREATE POLICY "Owner adds shades" ON public.colour_shades FOR INSERT TO authenticated WITH CHECK (public.is_owner());
CREATE POLICY "Owner edits shades" ON public.colour_shades FOR UPDATE TO authenticated USING (public.is_owner()) WITH CHECK (public.is_owner());
CREATE POLICY "Owner deletes shades" ON public.colour_shades FOR DELETE TO authenticated USING (public.is_owner());

CREATE INDEX colour_shades_family_idx ON public.colour_shades (family);

INSERT INTO public.colour_shades (code, name, hex, family, sort_order) VALUES
('RAL 1000','Green beige','#CDBA88','yellow',10),
('RAL 1001','Beige','#D0B084','yellow',11),
('RAL 1003','Signal yellow','#F9A800','yellow',12),
('RAL 1013','Oyster white','#E3D9C6','white',13),
('RAL 1014','Ivory','#DDC49A','yellow',14),
('RAL 1015','Light ivory','#E6D2B5','white',15),
('RAL 1021','Colza yellow','#F6B600','yellow',16),
('RAL 1023','Traffic yellow','#F7B500','yellow',17),
('RAL 1034','Pastel yellow','#EFA94A','yellow',18),
('RAL 2000','Yellow orange','#DA6E00','orange',20),
('RAL 2004','Pure orange','#E75B12','orange',21),
('RAL 3000','Flame red','#A72920','red',30),
('RAL 3003','Ruby red','#861A22','red',31),
('RAL 3005','Wine red','#5E2028','red',32),
('RAL 3009','Oxide red','#6D342D','red',33),
('RAL 3015','Light pink','#D8A0A6','pink',34),
('RAL 3020','Traffic red','#BB1E10','red',35),
('RAL 4005','Blue lilac','#6C6894','purple',40),
('RAL 5002','Ultramarine blue','#20214F','blue',50),
('RAL 5005','Signal blue','#154889','blue',51),
('RAL 5012','Light blue','#3B83BD','blue',52),
('RAL 5014','Pigeon blue','#637D96','blue',53),
('RAL 5015','Sky blue','#2271B3','blue',54),
('RAL 5017','Traffic blue','#0E518D','blue',55),
('RAL 5024','Pastel blue','#6093AC','blue',56),
('RAL 6002','Leaf green','#2D572C','green',60),
('RAL 6005','Moss green','#0F4336','green',61),
('RAL 6011','Reseda green','#587246','green',62),
('RAL 6018','Yellow green','#48A43F','green',63),
('RAL 6019','Pastel green','#B9CEAC','green',64),
('RAL 6029','Mint green','#006F3D','green',65),
('RAL 7001','Silver grey','#8A9597','grey',70),
('RAL 7016','Anthracite grey','#383E42','grey',71),
('RAL 7032','Pebble grey','#B5B0A1','grey',72),
('RAL 7035','Light grey','#C5C7C4','grey',73),
('RAL 7040','Window grey','#9DA3A6','grey',74),
('RAL 7047','Telegrey 4','#CFD0CF','grey',75),
('RAL 8001','Ochre brown','#9D622B','brown',80),
('RAL 8011','Nut brown','#5A3826','brown',81),
('RAL 8014','Sepia brown','#4A3526','brown',82),
('RAL 8017','Chocolate brown','#45302B','brown',83),
('RAL 9001','Cream','#E9E0D2','white',90),
('RAL 9002','Grey white','#D7D5CB','white',91),
('RAL 9003','Signal white','#ECECE7','white',92),
('RAL 9005','Jet black','#0A0A0D','black',93),
('RAL 9006','White aluminium','#A5A8A6','grey',94),
('RAL 9010','Pure white','#F1ECE1','white',95),
('RAL 9016','Traffic white','#F1F0EA','white',96);