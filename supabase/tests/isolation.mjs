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
await db.exec("reset role");
await db.exec(await readFile(new URL("../migrations/202612170002_event_editor.sql",import.meta.url),"utf8"));
await as(b);
const draftId="33333333-3333-4333-8333-333333333333";
const draft={id:draftId,title:"New event",description:"",category:"Music",format:"in_person",venue:"Venue",timezone:"Africa/Lagos",visibility:"public",feePayer:"",artworkPath:null,start:"",end:"",tickets:[{name:"Standard",description:"",paid:false,price:"",quantity:"10",start:"",end:""}]};
const save=(d,v)=>db.query("select save_event_draft($1::jsonb,$2) as revision",[JSON.stringify(d),v]);
assert.equal((await save(draft,0)).rows[0].revision,1);
assert.equal((await save({...draft,title:"Updated"},1)).rows[0].revision,2);
await assert.rejects(save(draft,1),/Draft changed/);
await assert.rejects(save({...draft,title:"Must roll back",tickets:[{...draft.tickets[0],quantity:"0"}]},2),/check constraint/);
assert.equal((await db.query("select title from events where id=$1",[draftId])).rows[0].title,"Updated");
assert.equal((await db.query("select count(*)::int as total from ticket_types where event_id=$1",[draftId])).rows[0].total,1);
await as(a);
await assert.rejects(save(draft,0));
await as(b);
assert.equal((await db.query("select title from events where id=$1",[draftId])).rows[0].title,"Updated");
await as();
await assert.rejects(save(draft,0),/permission denied/);

await db.exec("reset role");
await db.exec(await readFile(new URL("../migrations/20261217212725_event_management.sql",import.meta.url),"utf8"));
await as(b);
const complete={...draft,title:"Ready to share",description:"Public description",start:"2030-06-01T14:00",end:"2030-06-01T17:00",address:"Yaba, Lagos",onlineInfo:"PRIVATE_JOIN_TOKEN",artworkPath:b+"/poster.webp",artworkFit:"contain"};
await db.exec(`insert into storage.objects values('gadar-artwork','${b}/poster.webp'),('gadar-public','${draftId}/poster.webp')`);
const publish=(v)=>db.query("select publish_event($1::uuid,$2,$3) as slug",[draftId,v,draftId+"/poster.webp"]);
await save({...complete,tickets:[{...complete.tickets[0],paid:true,price:"5000"}]},2);
await assert.rejects(publish(3),/Paid sales/);
await save(complete,3);
await assert.rejects(publish(3),/Event changed/);
const slug=(await publish(4)).rows[0].slug;
assert.equal((await publish(4)).rows[0].slug,slug,"Publication is idempotent");
await as(a);
await assert.rejects(publish(4),/Event unavailable/);
assert.equal((await db.query("select * from events where id=$1",[draftId])).rows.length,0,"Other owners cannot read editor data");
await as();
await assert.rejects(db.query("select * from events"),/permission denied/);
await assert.rejects(db.query("select * from private.event_publications"),/permission denied/);
const readPublic=()=>db.query("select event_page($1) as page",[slug]);
const live=(await readPublic()).rows[0].page;
assert.equal(live.title,"Ready to share");
assert.ok(!JSON.stringify(live).includes("PRIVATE_JOIN_TOKEN"));
assert.ok(!JSON.stringify(live).includes(b));
assert.equal(live.onlineInfo,undefined);
await assert.rejects(publish(4),/permission denied/);
await as(b);
await save({...complete,title:"Unpublished changes",visibility:"unlisted"},4);
assert.equal((await readPublic()).rows[0].page.title,"Ready to share");
await publish(5);
assert.equal((await readPublic()).rows[0].page.title,"Unpublished changes");
await db.exec("delete from events");
assert.equal((await db.query("select * from events where id=$1",[draftId])).rows.length,1,"Published records cannot be deleted");
await as();
assert.equal((await readPublic()).rows[0].page.visibility,"unlisted","Direct-link lookup supports unlisted pages without granting list access");
assert.equal((await db.query("select event_page('unknown') as page")).rows[0].page,null);
console.log("Publication, free-only rules, stale versions, staged edits, public projection and owner isolation passed.");

await db.exec("reset role");
await db.exec(await readFile(new URL("../migrations/20261217214723_live_discovery.sql",import.meta.url),"utf8"));
const discover=async()=>(await db.query("select discover_events() as list")).rows[0].list;
await as();
assert.deepEqual(await discover(),[],"Unlisted events stay out of discovery");
await as(b);
await save({...complete,title:"Listed publicly",visibility:"public"},5);
assert.deepEqual(await discover(),[],"Staged visibility changes do not list an event");
await publish(6);
await as();
const listed=await discover();
assert.equal(listed.length,1);
assert.equal(listed[0].title,"Listed publicly");
assert.equal(listed[0].slug,slug);
assert.ok(listed[0].publishedAt);
assert.ok(!JSON.stringify(listed).includes("PRIVATE_JOIN_TOKEN"));
assert.ok(!JSON.stringify(listed).includes(b),"No private artwork path or account id");
await as(a);
assert.equal((await discover()).length,1,"Signed-in visitors see the same list");
await db.exec(`reset role;update private.event_publications set payload=jsonb_set(payload,'{end}',to_jsonb(now()-interval '1 minute'))`);
await as();
assert.deepEqual(await discover(),[],"Ended events leave discovery");
assert.equal((await readPublic()).rows[0].page.title,"Listed publicly","Ended events keep their direct page");
await assert.rejects(db.query("select private.discover_events() from private.event_publications"),/permission denied/);
console.log("Discovery lists only current public publications and excludes private fields.");
await db.close();
console.log(
  "Migration, owner isolation, private storage, draft, public and unlisted and atomic onboarding checks passed",
);
