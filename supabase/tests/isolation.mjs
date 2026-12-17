import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const db = new PGlite();
const a = "11111111-1111-4111-8111-111111111111",
  b = "22222222-2222-4222-8222-222222222222";
// Provide only the Supabase-specific objects needed for this isolated test.
await db.exec(`create role anon;create role authenticated;create schema auth;create schema storage;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create table storage.buckets(id text,name text,public boolean,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema auth,storage to authenticated,anon;
grant select,insert on storage.objects to authenticated;
create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;`);
await db.exec(
  await readFile(
    new URL("../migrations/202612160001_organizers.sql", import.meta.url),
    "utf8",
  ),
);
const as = async (id) =>
  db.exec(
    `reset role;set role ${id ? "authenticated" : "anon"};set test.uid='${id || ""}'`,
  );
const rows = async (table) => (await db.query("select * from " + table)).rows;
await as(a);
await db.exec(`insert into profiles(id) values ('${a}');insert into organizers(id,owner_id,name) values('${a}','${a}','Host');
insert into organizer_members(organizer_id,user_id) values('${a}','${a}');
insert into events(organizer_id,title) values('${a}','Private');
insert into ticket_types(event_id,name,price_kobo,quantity) select id,'Standard',0,12 from events;
insert into storage.objects values('gadar-artwork','${a}/poster.jpg')`);
assert.equal((await rows("events")).length, 1);
await assert.rejects(
  db.exec("update events set status='published'"),
  /permission denied/,
);
await as(b);
for (const t of [
  "profiles",
  "organizers",
  "organizer_members",
  "events",
  "ticket_types",
  "storage.objects",
])
  assert.equal((await rows(t)).length, 0, t);
await assert.rejects(
  db.exec(`insert into events(organizer_id) values('${a}')`),
  /row-level security/,
);
await assert.rejects(
  db.exec(
    `insert into storage.objects values('gadar-artwork','${a}/other.jpg')`,
  ),
  /row-level security/,
);
await db.exec("update events set title='Other'; delete from events");
await as();
assert.equal((await rows("events")).length, 0);
await db.exec(
  `reset role;update events set status='published',slug='sample',description='Details',artwork_path='art',format='online',location='Online',category='Music',starts_at=now(),ends_at=now()+interval '1 hour'`,
);
await as();
assert.equal((await rows("events"))[0].title, "Private");
assert.equal((await rows("ticket_types")).length, 1);
await as(a);
await db.exec("delete from events");
assert.equal((await rows("events")).length, 1);
await db.exec("reset role;update events set visibility='unlisted'");
await as();
assert.equal((await rows("events")).length, 0);
assert.equal((await rows("ticket_types")).length, 0);
await db.exec("reset role");
await db.exec(await readFile(new URL("../migrations/202612170001_onboarding.sql",import.meta.url),"utf8"));
await as(b);
await assert.rejects(db.exec("select complete_onboarding('Sam','',null,null)"),/Invalid organizer/);
assert.equal((await rows("profiles")).length,0,"Invalid onboarding must leave no profile");
await assert.rejects(db.exec(`select complete_onboarding('Sam','Sam Studio',null,'${a}/logo.png')`),/Invalid artwork owner/);
const first=(await db.query("select complete_onboarding('Sam','Sam Studio','Hello',null) as id")).rows[0].id;
const second=(await db.query("select complete_onboarding('Sam','Changed',null,null) as id")).rows[0].id;
assert.equal(first,second);
assert.equal((await rows("organizers")).length,1);
assert.equal((await rows("organizers"))[0].name,"Sam Studio");
assert.equal((await rows("profiles"))[0].full_name,"Sam");
assert.equal((await rows("organizer_members")).length,1);
await as();
await assert.rejects(db.exec("select complete_onboarding('Sam','Host',null,null)"),/permission denied/);
await db.close();
console.log(
  "Migration, owner isolation, private storage, draft, public and unlisted and atomic onboarding checks passed",
);
