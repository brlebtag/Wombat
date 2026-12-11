-- A shop, as pg_dump writes it: the keys come later, in ALTER TABLE.
SET statement_timeout = 0;
SELECT pg_catalog.set_config('search_path', '', false);

CREATE SCHEMA sales;

CREATE TYPE public.order_state AS ENUM ('new', 'paid', 'sent');

CREATE FUNCTION public.touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = now();  -- a ; inside the body
    RETURN NEW;
END $$;

CREATE SEQUENCE public.customers_id_seq START WITH 1;

CREATE TABLE public.customers (
    id integer NOT NULL,
    email character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.customers OWNER TO shop;
ALTER TABLE public.customers_id_seq OWNER TO shop;
ALTER TABLE ONLY public.customers ALTER COLUMN id SET DEFAULT nextval('public.customers_id_seq'::regclass);

CREATE TABLE sales.orders (
    id bigint GENERATED ALWAYS AS IDENTITY,
    customer_id integer NOT NULL,
    state public.order_state DEFAULT 'new'::public.order_state NOT NULL,
    total numeric(10,2) DEFAULT 0 NOT NULL,
    CONSTRAINT positive_total CHECK ((total >= (0)::numeric))
);

CREATE TABLE sales.order_lines (
    order_id bigint NOT NULL,
    product text NOT NULL,
    quantity integer DEFAULT 1 NOT NULL
)
PARTITION BY HASH (order_id);

CREATE TABLE sales.order_lines_p0 (
    order_id bigint NOT NULL,
    product text NOT NULL,
    quantity integer DEFAULT 1 NOT NULL
);

ALTER TABLE ONLY sales.order_lines ATTACH PARTITION sales.order_lines_p0 FOR VALUES WITH (modulus 1, remainder 0);

CREATE VIEW sales.big_orders AS
 SELECT o.id,
    c.email,
    o.total
   FROM (sales.orders o
     JOIN public.customers c ON ((c.id = o.customer_id)))
  WHERE (o.total > (1000)::numeric);

ALTER TABLE ONLY public.customers ADD CONSTRAINT customers_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.customers ADD CONSTRAINT customers_email_key UNIQUE (email);
ALTER TABLE ONLY sales.orders ADD CONSTRAINT orders_pkey PRIMARY KEY (id);
ALTER TABLE ONLY sales.order_lines ADD CONSTRAINT order_lines_pkey PRIMARY KEY (order_id, product);

CREATE INDEX orders_by_customer ON sales.orders USING btree (customer_id);
CREATE INDEX customers_lower_email ON public.customers USING btree (lower((email)::text));

ALTER TABLE ONLY sales.orders
    ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;
ALTER TABLE ONLY sales.order_lines
    ADD CONSTRAINT order_lines_order_id_fkey FOREIGN KEY (order_id) REFERENCES sales.orders(id);

CREATE TRIGGER touch BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.touch();
COMMENT ON TABLE public.customers IS 'The people who buy.';
GRANT ALL ON SCHEMA sales TO shop;
