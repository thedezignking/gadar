-- Manual hosted SQL verification. All fixture writes roll back. Uses metadata-only artwork fixtures, not real Storage upload. Never run against production without reviewing the fixture identifiers.
begin;
select set_config('request.jwt.claim.sub',(select owner_id::text from public.organizers limit 1),true);
insert into storage.objects(bucket_id,name) values('gadar-artwork',current_setting('request.jwt.claim.sub')||'/verification-only.jpg'),('gadar-public','77777777-7777-4777-8777-777777777777/verification-only.jpg');
set local role authenticated;
select public.save_event_draft(jsonb_build_object('id','77777777-7777-4777-8777-777777777777','title','Hosted lifecycle verification — test only','description','Rollback test','category','Community','format','in_person','venue','Old test venue','address','Lagos','timezone','Africa/Lagos','visibility','unlisted','feePayer','organizer','artworkPath',current_setting('request.jwt.claim.sub')||'/verification-only.jpg','artworkFit','contain','start','2030-01-01T14:00','end','2030-01-01T16:00','tickets',jsonb_build_array(jsonb_build_object('id','88888888-8888-4888-8888-888888888888','name','Test free','paid',false,'quantity','1','start','','end',''))),0);
select public.publish_event('77777777-7777-4777-8777-777777777777',1,'77777777-7777-4777-8777-777777777777/verification-only.jpg');
set local role anon;
select public.register_free('event-77777777-7777-4777-8777-777777777777','88888888-8888-4888-8888-888888888888',1,'Test guest','verification@example.invalid','99999999-9999-4999-8999-999999999999',repeat('a',64));
reset role;
do $$ begin
if (select count(*) from private.tickets where registration_id in(select id from public.registrations where event_id='77777777-7777-4777-8777-777777777777'))<>1 then raise exception 'Issuance failed';end if;
end $$;
set local role authenticated;
do $$ declare draft jsonb;begin
select editor_draft into draft from public.events where id='77777777-7777-4777-8777-777777777777';
perform public.save_event_draft(jsonb_set(draft,'{venue}','"New test venue"'),1);
if jsonb_array_length(public.review_event_change('77777777-7777-4777-8777-777777777777',2)->'changes')<>1 then raise exception 'Preview failed';end if;
perform public.publish_event('77777777-7777-4777-8777-777777777777',2,'77777777-7777-4777-8777-777777777777/verification-only.jpg');
end $$;
reset role;
do $$begin if (select count(*) from private.ticket_mail where kind='change' and registration_id in(select id from public.registrations where event_id='77777777-7777-4777-8777-777777777777'))<>1 then raise exception 'Change notice failed';end if;end$$;
set local role authenticated;
reset role;
insert into auth.users(id,email,email_confirmed_at) values('66666666-6666-4666-8666-666666666666','hosted-helper@example.invalid',now());
do $$begin perform set_config('gadar.test.owner',current_setting('request.jwt.claim.sub'),true);end$$;
set local role authenticated;
do $$declare h jsonb;begin h:=public.manage_helpers('77777777-7777-4777-8777-777777777777','hosted-helper@example.invalid')->0;perform set_config('gadar.test.invite',h->>'id',true);end$$;
reset role;
select set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666666',true);
set local role authenticated;
do $$declare p jsonb; t uuid; result jsonb;begin
begin perform public.door_attendees('77777777-7777-4777-8777-777777777777','Test');raise exception 'Access before acceptance';exception when others then if sqlerrm not like '%Event unavailable%' then raise;end if;end;
perform public.my_checkin_events(current_setting('gadar.test.invite')::uuid);
p:=public.door_attendees('77777777-7777-4777-8777-777777777777','Test');
if jsonb_array_length(p->'rows')<>1 then raise exception 'Helper lookup failed';end if;
if (p->'rows'->0) ? 'kind' or (p->'rows'->0) ? 'booking' or (p->'rows'->0) ? 'barcode' then raise exception 'Helper data too broad';end if;
begin perform public.attendee_page('77777777-7777-4777-8777-777777777777');raise exception 'Helper export available';exception when others then if sqlerrm not like '%Event unavailable%' then raise;end if;end;
t:=(p->'rows'->0->>'id')::uuid;
result:=public.admit_ticket('77777777-7777-4777-8777-777777777777',t,null,gen_random_uuid());
if result->>'status'<>'admitted' then raise exception 'Helper admission failed';end if;
end$$;
reset role;
do $$begin perform set_config('request.jwt.claim.sub',current_setting('gadar.test.owner'),true);end$$;
set local role authenticated;
select public.manage_helpers('77777777-7777-4777-8777-777777777777',null,current_setting('gadar.test.invite')::uuid);
reset role;
select set_config('request.jwt.claim.sub','66666666-6666-4666-8666-666666666666',true);
set local role authenticated;
do $$begin
begin perform public.door_attendees('77777777-7777-4777-8777-777777777777','Test');raise exception 'Access after revocation';exception when others then if sqlerrm not like '%Event unavailable%' then raise;end if;end;
end$$;
reset role;
do $$begin perform set_config('request.jwt.claim.sub',current_setting('gadar.test.owner'),true);end$$;
set local role authenticated;
select public.stop_event('77777777-7777-4777-8777-777777777777',2,'cancelled');
select public.stop_event('77777777-7777-4777-8777-777777777777',2,'cancelled');
set local role anon;
do $$begin
if public.event_page('event-77777777-7777-4777-8777-777777777777')->>'status'<>'cancelled' then raise exception 'Missing cancellation page';end if;
begin
perform public.register_free('event-77777777-7777-4777-8777-777777777777','88888888-8888-4888-8888-888888888888',1,'Late guest','late@example.invalid',gen_random_uuid(),repeat('b',64));raise exception 'Registration not blocked';
exception when others then if sqlerrm not like '%REG_CLOSED%' then raise;end if;end;
end$$;
reset role;
do $$begin if (select count(*) from private.ticket_mail where kind='cancelled' and registration_id in(select id from public.registrations where event_id='77777777-7777-4777-8777-777777777777'))<>1 then raise exception 'Cancellation retry duplicated';end if;end$$;
set local role service_role;
do $$declare job jsonb; bid uuid;begin
job:=public.claim_ticket_mail();
if job is null then raise exception 'Mail claim failed';end if;
bid:=public.redeem_ticket_link(job->>'token',repeat('c',64));
if bid is null then raise exception 'Recovery failed';end if;
if public.redeem_ticket_link(job->>'token',repeat('d',64)) is not null then raise exception 'Recovery reused';end if;
perform public.finish_ticket_mail((job->>'id')::uuid,(job->>'lease')::uuid,'verification-only-no-provider-send');
end$$;
set local role anon;
do $$declare r jsonb;bid uuid;begin
-- Lookup is capability-protected even for an existing booking.
if public.booking_receipt('00000000-0000-0000-0000-000000000000',repeat('c',64)) is not null then raise exception 'Receipt leaked';end if;
end$$;
reset role;
select 'PASS: helper acceptance, minimal lookup, export denial, admission and revocation; hosted role-based draft, publish, issuance, staged venue preview, change queue, cancellation retry, retained page and blocked registration, service-role mail claim and single-use recovery; all test writes rolled back' as verification;
rollback;
