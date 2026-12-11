-- A shop in SQLite.
PRAGMA foreign_keys = ON;
BEGIN TRANSACTION;
CREATE TABLE [Customer] (
    [CustomerId] INTEGER PRIMARY KEY AUTOINCREMENT,
    [Email] NVARCHAR(255) NOT NULL UNIQUE,
    [Note]
);
CREATE TABLE "Order Line" (
    order_id INTEGER NOT NULL REFERENCES "Order"(id),
    product TEXT NOT NULL,
    PRIMARY KEY (order_id, product)
);
CREATE TABLE IF NOT EXISTS "Order" (
    id INTEGER PRIMARY KEY,
    customer INTEGER NOT NULL REFERENCES Customer,
    total REAL NOT NULL DEFAULT 0 CHECK (total >= 0),
    placed TEXT DEFAULT (datetime('now'))
);
CREATE INDEX order_by_customer ON "Order" (customer);
CREATE VIEW all_orders AS SELECT * FROM "Order";
COMMIT;
