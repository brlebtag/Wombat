-- What --from-sql skips, with a warning for each.
CREATE TABLE copy AS SELECT * FROM somewhere;
CREATE TABLE rooms (
  id int PRIMARY KEY,
  id int,
  name text,
  booked tsrange,
  owner_id int REFERENCES people (id),
  EXCLUDE USING gist (booked WITH &&),
  LIKE templates
);
CREATE INDEX ON missing (a);
ALTER TABLE nowhere ADD CONSTRAINT k PRIMARY KEY (id);
CREATE VIEW v AS SELECT count(*) FROM rooms;
