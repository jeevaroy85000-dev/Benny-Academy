-- BENNY ACADEMY V2 database setup
-- Run this entire file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'student' check (role in ('student','admin')),
  points integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  level text default 'Beginner',
  published boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  content text,
  video_url text,
  pdf_path text,
  position integer default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  question text not null,
  options jsonb not null check (jsonb_typeof(options)='array' and jsonb_array_length(options)=4),
  created_at timestamptz not null default now()
);
create table if not exists public.exam_answer_keys (
  question_id uuid primary key references public.exam_questions(id) on delete cascade,
  correct_index integer not null check (correct_index between 0 and 3)
);
create table if not exists public.lesson_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique(user_id, lesson_id)
);
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  score integer not null,
  correct_count integer not null,
  total_count integer not null,
  passed boolean not null,
  created_at timestamptz not null default now()
);
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  exam_attempt_id uuid references public.exam_attempts(id) on delete set null,
  issued_at timestamptz not null default now(),
  unique(user_id,course_id)
);

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 insert into public.profiles(id,display_name)
 values(new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)))
 on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.complete_lesson(p_lesson_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare inserted_id uuid;
begin
 if auth.uid() is null then raise exception 'Please sign in'; end if;
 if not exists (
   select 1 from public.lessons l join public.courses c on c.id=l.course_id
   where l.id=p_lesson_id and c.published=true
 ) then raise exception 'Lesson not found'; end if;
 insert into public.lesson_completions(user_id,lesson_id)
 values(auth.uid(),p_lesson_id)
 on conflict(user_id,lesson_id) do nothing
 returning id into inserted_id;
 if inserted_id is not null then
   update public.profiles set points=points+10 where id=auth.uid();
 end if;
 return jsonb_build_object('completed',true,'new_completion',inserted_id is not null);
end; $$;

create or replace view public.leaderboard as
select display_name, points from public.profiles
where role='student' order by points desc, display_name asc;

-- Exam answers are checked on the server. Correct answers are never sent to students.
create or replace function public.submit_course_exam(p_course_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare q record; ans jsonb; total integer:=0; correct integer:=0; pct integer:=0; passed_flag boolean:=false; attempt uuid;
begin
 if auth.uid() is null then raise exception 'Please sign in'; end if;
 if jsonb_typeof(p_answers)<>'array' then raise exception 'Invalid answers'; end if;
 for q in select eq.id,ak.correct_index from public.exam_questions eq
   join public.exam_answer_keys ak on ak.question_id=eq.id
   where eq.course_id=p_course_id loop
   total:=total+1;
   select value into ans from jsonb_array_elements(p_answers) where value->>'question_id'=q.id::text limit 1;
   if ans is not null and (ans->>'answer') ~ '^[0-3]$' and (ans->>'answer')::int=q.correct_index then correct:=correct+1; end if;
 end loop;
 if total=0 then raise exception 'No exam questions available'; end if;
 pct:=round(correct*100.0/total); passed_flag:=pct>=60;
 insert into public.exam_attempts(user_id,course_id,score,correct_count,total_count,passed)
 values(auth.uid(),p_course_id,pct,correct,total,passed_flag) returning id into attempt;
 if passed_flag then
   insert into public.certificates(user_id,course_id,exam_attempt_id)
   values(auth.uid(),p_course_id,attempt) on conflict(user_id,course_id) do nothing;
   update public.profiles set points=points+25 where id=auth.uid();
 end if;
 return jsonb_build_object('score',pct,'correct',correct,'total',total,'passed',passed_flag);
end; $$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_answer_keys enable row level security;
alter table public.lesson_completions enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.certificates enable row level security;

drop policy if exists "profiles visible to signed in" on public.profiles;
create policy "profiles visible to signed in" on public.profiles for select to authenticated using (true);
drop policy if exists "published courses readable" on public.courses;
create policy "published courses readable" on public.courses for select using (published=true or public.is_admin());
drop policy if exists "admins manage courses" on public.courses;
create policy "admins manage courses" on public.courses for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "lessons readable" on public.lessons;
create policy "lessons readable" on public.lessons for select using (exists(select 1 from public.courses c where c.id=course_id and (c.published=true or public.is_admin())));
drop policy if exists "admins manage lessons" on public.lessons;
create policy "admins manage lessons" on public.lessons for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "questions readable to signed in" on public.exam_questions;
create policy "questions readable to signed in" on public.exam_questions for select to authenticated using (true);
drop policy if exists "admins manage questions" on public.exam_questions;
create policy "admins manage questions" on public.exam_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins manage answer keys" on public.exam_answer_keys;
create policy "admins manage answer keys" on public.exam_answer_keys for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "students see own completions" on public.lesson_completions;
create policy "students see own completions" on public.lesson_completions for select to authenticated using (user_id=auth.uid());
drop policy if exists "students see own attempts" on public.exam_attempts;
create policy "students see own attempts" on public.exam_attempts for select to authenticated using (user_id=auth.uid());
drop policy if exists "students see own certificates" on public.certificates;
create policy "students see own certificates" on public.certificates for select to authenticated using (user_id=auth.uid());

-- Create a public bucket for course PDF handouts.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('study-pdfs','study-pdfs',true,15728640,array['application/pdf'])
on conflict(id) do nothing;
drop policy if exists "public can read study pdfs" on storage.objects;
create policy "public can read study pdfs" on storage.objects for select using (bucket_id='study-pdfs');
drop policy if exists "admins upload study pdfs" on storage.objects;
create policy "admins upload study pdfs" on storage.objects for insert to authenticated with check (bucket_id='study-pdfs' and public.is_admin());
drop policy if exists "admins update study pdfs" on storage.objects;
create policy "admins update study pdfs" on storage.objects for update to authenticated using (bucket_id='study-pdfs' and public.is_admin()) with check (bucket_id='study-pdfs' and public.is_admin());
drop policy if exists "admins delete study pdfs" on storage.objects;
create policy "admins delete study pdfs" on storage.objects for delete to authenticated using (bucket_id='study-pdfs' and public.is_admin());

-- IMPORTANT: after you create your account, replace the email below with your own email and run:
-- update public.profiles p set role='admin' from auth.users u where p.id=u.id and u.email='YOUR_EMAIL@example.com';
