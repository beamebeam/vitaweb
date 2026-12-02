-- Store PIN verification material as a salted hash instead of plaintext.
alter table profiles add column if not exists pin_hash text;
alter table profiles add column if not exists pin_salt text;
