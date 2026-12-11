-- From shop-schemas.wombat by wombat --to-sql postgres.

CREATE SCHEMA IF NOT EXISTS sales;
CREATE SCHEMA IF NOT EXISTS stock;

CREATE TABLE sales.customers (
  id bigint,
  email text NOT NULL UNIQUE,
  PRIMARY KEY (id)
);

CREATE TABLE sales.orders (
  id bigint,
  customer_id bigint NOT NULL,
  total numeric NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT positive_total CHECK (total >= 0)
);

CREATE TABLE stock.products (
  id bigint,
  name text NOT NULL,
  price numeric NOT NULL,
  PRIMARY KEY (id),
  CHECK (price > 0)
);

CREATE TABLE order_lines (
  order_id bigint,
  product_id bigint,
  quantity int NOT NULL,
  PRIMARY KEY (order_id, product_id),
  CHECK (quantity > 0)
);

ALTER TABLE sales.orders ADD FOREIGN KEY (customer_id) REFERENCES sales.customers (id);
ALTER TABLE order_lines ADD FOREIGN KEY (order_id) REFERENCES sales.orders (id);
ALTER TABLE order_lines ADD FOREIGN KEY (product_id) REFERENCES stock.products (id);

-- The view big_orders reads sales.orders, sales.customers. Write its query:
-- CREATE VIEW big_orders AS
--   SELECT id, email, total
--   FROM sales.orders, sales.customers;
