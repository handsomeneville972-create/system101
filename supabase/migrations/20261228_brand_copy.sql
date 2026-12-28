-- Brand copy: Suggy -> Signals in notification and group-chat system copy.
-- Idempotent: replaces function definitions and rewrites existing visible copy.

CREATE OR REPLACE FUNCTION public.notify_suggy_settled()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  g public.groups;
  v_href text;
  r record;
begin
  if new.status not in ('published', 'rejected') or old.status = new.status then
    return new;
  end if;

  select * into g from public.groups where id = new.group_id;
  if not found then return new; end if;

  v_href := case when new.status = 'published' then '/suggy' else '/groups/' || g.slug end;

  for r in
    select distinct u.user_id
    from (
      select g.leader_id as user_id
      union
      select voter_id as user_id from public.suggy_votes where suggy_id = new.id
    ) u
    where u.user_id is not null
  loop
    perform public.push_notification(
      r.user_id, null,
      case when new.status = 'published' then 'suggy_published' else 'suggy_rejected' end,
      new.group_id, 'suggy', new.id, v_href,
      case when new.status = 'published' then 'Signal passed' else 'Signal rejected' end,
      case when new.status = 'published'
        then new.title || ' is now on Signals.'
        else new.title || ' did not reach 80%.'
      end,
      'suggy:' || new.id || ':' || new.status
    );
  end loop;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.settle_group_suggies(p_group uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r public.suggies;
  v_up int;
  v_down int;
  v_total int;
  v_rate int;
  v_expired int := 0;
  v_passed int := 0;
  v_conversation uuid;
  v_sender uuid;
begin
  for r in
    select * from public.suggies
    where group_id = p_group and status = 'voting'
      and decide_by is not null and decide_by <= now()
    for update
  loop
    select count(*) filter (where up), count(*) filter (where not up)
      into v_up, v_down
      from public.suggy_votes where suggy_id = r.id;
    v_total := v_up + v_down;
    v_rate := case when v_total > 0 then round((v_up::numeric / v_total) * 100) else 0 end;

    update public.suggies
      set votes_yes = v_up, votes_no = v_down
      where id = r.id;

    if v_total >= 1 and (v_up::numeric / v_total) >= 0.8 then
      update public.suggies
        set status = 'published', outcome_reason = null
        where id = r.id;
      v_passed := v_passed + 1;
      v_conversation := public.group_conversation_id(p_group);
      if v_conversation is not null then
        v_sender := coalesce(r.author_id, (select leader_id from public.groups where id = p_group));
        if v_sender is not null then
          insert into public.messages (conversation_id, sender_id, body, kind, meta)
          values (
            v_conversation, v_sender,
            'Signal passed at ' || v_rate || '% and entered Signals',
            'system',
            jsonb_build_object('signalId', r.id, 'event', 'signal_passed', 'rate', v_rate)
          );
        end if;
      end if;
    else
      update public.suggies
        set status = 'rejected',
            outcome_reason = coalesce(outcome_reason, 'Not enough yes votes (80% required).')
        where id = r.id;
      -- A signal that runs out the clock leaves one quiet system line.
      v_conversation := public.group_conversation_id(p_group);
      if v_conversation is not null then
        v_sender := coalesce(r.author_id, (select leader_id from public.groups where id = p_group));
        if v_sender is not null then
          insert into public.messages (conversation_id, sender_id, body, kind, meta)
          values (
            v_conversation, v_sender,
            'Signal ended at ' || v_rate || '% without passing',
            'system',
            jsonb_build_object('signalId', r.id, 'event', 'signal_failed', 'rate', v_rate)
          );
        end if;
      end if;
    end if;
    v_expired := v_expired + 1;
  end loop;

  return jsonb_build_object('expired', v_expired, 'passed', v_passed);
end;
$function$;

CREATE OR REPLACE FUNCTION public.vote_group_suggy(p_suggy uuid, p_vote text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  s public.suggies;
  v_up int;
  v_down int;
  v_total int;
  v_rate int;
  v_conversation uuid;
  v_sender uuid;
begin
  if uid is null then
    raise exception 'Please sign in.' using errcode = 'P0001';
  end if;
  select * into s from public.suggies where id = p_suggy for update;
  if not found then
    raise exception 'Signal not found.' using errcode = 'P0001';
  end if;
  if not public.is_group_member(s.group_id, uid) then
    raise exception 'Join the group to vote on this signal.' using errcode = 'P0001';
  end if;
  if s.status <> 'voting' then
    raise exception 'Voting is closed for this signal.' using errcode = 'P0001';
  end if;
  if s.decide_by is not null and now() > s.decide_by then
    raise exception 'Voting has ended for this signal.' using errcode = 'P0001';
  end if;
  if s.author_id is not null and s.author_id = uid then
    raise exception 'You cannot vote on your own signal.' using errcode = 'P0001';
  end if;
  if p_vote not in ('up','down','clear') then
    raise exception 'Unknown vote.' using errcode = 'P0001';
  end if;

  if p_vote = 'clear' then
    delete from public.suggy_votes where suggy_id = p_suggy and voter_id = uid;
  else
    insert into public.suggy_votes (suggy_id, voter_id, up)
    values (p_suggy, uid, p_vote = 'up')
    on conflict (suggy_id, voter_id)
    do update set up = excluded.up, reason = null, created_at = now();
  end if;

  select count(*) filter (where up), count(*) filter (where not up)
    into v_up, v_down
    from public.suggy_votes where suggy_id = p_suggy;
  v_total := v_up + v_down;
  v_rate := case when v_total > 0 then round((v_up::numeric / v_total) * 100) else 0 end;

  update public.suggies
    set votes_yes = v_up, votes_no = v_down
    where id = p_suggy;

  if v_total >= 1 and (v_up::numeric / v_total) >= 0.8 then
    update public.suggies
      set status = 'published', outcome_reason = null
      where id = p_suggy;
    v_conversation := public.group_conversation_id(s.group_id);
    if v_conversation is not null then
      v_sender := coalesce(s.author_id, (select leader_id from public.groups where id = s.group_id));
      if v_sender is not null then
        insert into public.messages (conversation_id, sender_id, body, kind, meta)
        values (
          v_conversation, v_sender,
          'Signal passed at ' || v_rate || '% and entered Signals',
          'system',
          jsonb_build_object('signalId', p_suggy, 'event', 'signal_passed', 'rate', v_rate)
        );
      end if;
    end if;
    return jsonb_build_object(
      'status', 'published', 'upvotes', v_up, 'downvotes', v_down,
      'pass_rate', v_rate, 'passed', true
    );
  end if;

  return jsonb_build_object(
    'status', 'voting', 'upvotes', v_up, 'downvotes', v_down,
    'pass_rate', v_rate, 'passed', false
  );
end;
$function$;

UPDATE public.notifications
SET body = replace(body, ' is now on Suggy.', ' is now on Signals.')
WHERE body LIKE '% is now on Suggy.%';

UPDATE public.messages
SET body = replace(body, 'entered Suggy', 'entered Signals')
WHERE kind = 'system' AND body LIKE '%entered Suggy%';
