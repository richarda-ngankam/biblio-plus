create sequence ticket_seq;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null,
  role text not null default 'reader' check (role in ('reader','admin'))
);

create table books (
  id int primary key, title text not null, author text not null,
  category text, year int, cover text, summary text,
  state text not null default 'disponible'
    check (state in ('disponible','reserve','emprunte','indisponible'))
);

create table favorites (
  user_id uuid references profiles(id) on delete cascade,
  book_id int references books(id) on delete cascade,
  primary key (user_id, book_id)
);

create table loans (
  id bigint generated always as identity primary key,
  ticket_number text unique not null,
  user_id uuid not null references profiles(id),
  book_id int not null references books(id),
  status text not null default 'reserve'
    check (status in ('reserve','emprunte','rendu','annule')),
  reserved_at timestamptz default now(),
  pickup_deadline date,
  borrowed_at timestamptz,
  due_at date,
  returned_at timestamptz
);

create function is_admin() returns boolean language sql security definer stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- profil créé automatiquement à l'inscription
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(btrim(new.email), ''),
      'Lecteur'
    )
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- réservation atomique : crée le ticket et passe le livre à « reserve »
create function reserve_book(p_book int) returns text language plpgsql security definer as $$
declare
  t text;
  book_state text;
begin
  if auth.uid() is null then
    raise exception 'Connexion requise';
  end if;
  select state into book_state from books where id = p_book for update;
  if not found then
    raise exception 'Livre introuvable';
  end if;
  if book_state <> 'disponible' then
    raise exception 'Livre non disponible';
  end if;
  t := 'RES-' || to_char(now(),'YYYY') || '-' || lpad(nextval('ticket_seq')::text, 4, '0');
  insert into loans(ticket_number, user_id, book_id, pickup_deadline)
    values (t, auth.uid(), p_book, current_date + 3);
  update books set state = 'reserve' where id = p_book;
  return t;
end $$;

alter table profiles  enable row level security;
alter table books     enable row level security;
alter table favorites enable row level security;
alter table loans     enable row level security;

create policy "livres lisibles"  on books     for select using (true);
create policy "livres admin"     on books     for all    using (is_admin()) with check (is_admin());
create policy "profil lisible"   on profiles  for select using (id = auth.uid() or is_admin());
create policy "favoris perso"    on favorites for all    using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "prêts lecture"    on loans     for select using (user_id = auth.uid() or is_admin());
create policy "prêts admin"      on loans     for update using (is_admin());

insert into books (id, title, author, category, year, summary, state)
values
  (1, 'Le Petit Prince', 'Antoine de Saint-Exupéry', 'Roman', 1943, 'Un aviateur échoué dans le désert rencontre un petit prince.', 'disponible'),
  (2, 'L''Étranger', 'Albert Camus', 'Roman', 1942, 'Meursault apprend la mort de sa mère et commet un meurtre sous le soleil d''Alger.', 'emprunte'),
  (3, '1984', 'George Orwell', 'Roman', 1949, 'Dans un monde totalitaire, Winston Smith tente de résister au Parti et à Big Brother.', 'disponible'),
  (4, 'Harry Potter à l''école des sorciers', 'J.K. Rowling', 'Jeunesse', 1997, 'Le jour de ses onze ans, Harry Potter découvre qu''il est un sorcier et entre à Poudlard.', 'disponible'),
  (5, 'Le Seigneur des Anneaux', 'J.R.R. Tolkien', 'Roman', 1954, 'Frodon Sacquet doit détruire l''Anneau Unique pour sauver la Terre du Milieu.', 'emprunte'),
  (6, 'Sapiens : Une brève histoire de l''humanité', 'Yuval Noah Harari', 'Documentaire', 2011, 'Une exploration fascinante de l''histoire de l''espèce humaine, de la préhistoire à nos jours.', 'disponible'),
  (7, 'L''Île au trésor', 'Robert Louis Stevenson', 'Jeunesse', 1883, 'Le jeune Jim Hawkins part à la recherche d''un trésor enfoui sur une île mystérieuse.', 'disponible'),
  (8, 'Une brève histoire du temps', 'Stephen Hawking', 'Documentaire', 1988, 'Un voyage à travers les mystères de l''univers, des trous noirs à la flèche du temps.', 'emprunte'),
  (9, 'Les Misérables', 'Victor Hugo', 'Roman', 1862, 'L''histoire de Jean Valjean, ancien bagnard, dans une France du XIXe siècle en pleine mutation.', 'disponible'),
  (10, 'Charlie et la Chocolaterie', 'Roald Dahl', 'Jeunesse', 1964, 'Charlie Bucket gagne un ticket d''or pour visiter la mystérieuse chocolaterie de Willy Wonka.', 'disponible'),
  (11, 'Le Monde de Sophie', 'Jostein Gaarder', 'Documentaire', 1991, 'Une jeune fille reçoit des lettres anonymes qui l''entraînent dans un cours d''histoire de la philosophie.', 'disponible'),
  (12, 'Fahrenheit 451', 'Ray Bradbury', 'Roman', 1953, 'Dans une société où les livres sont brûlés, un pompier commence à douter de sa mission.', 'emprunte')
on conflict (id) do nothing;