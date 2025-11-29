-- Insert Sample Tournaments
insert into public.tournaments (name, location, start_date, end_date, rounds, status, time_control)
values 
('Spring Championship 2024', 'New York Chess Club', '2024-03-15', '2024-03-17', 7, 'Completed', '90+30'),
('City Open Tournament', 'Downtown Arena', '2024-04-05', '2024-04-07', 9, 'In Progress', '60+0'),
('Regional Masters Cup', 'Grand Hotel', '2024-05-10', '2024-05-12', 5, 'Upcoming', '90+30');

-- Insert Sample Players
insert into public.players (name, rating, country)
values 
('Magnus Carlsen', 2830, 'Norway'),
('Fabiano Caruana', 2804, 'USA'),
('Hikaru Nakamura', 2789, 'USA'),
('Ding Liren', 2762, 'China');

-- Insert a Sample Game (linked to the first tournament)
insert into public.games (tournament_id, white_player_id, black_player_id, round_number, result, pgn, date)
values 
(
  (select id from tournaments where name = 'Spring Championship 2024' limit 1), 
  (select id from players where name = 'Magnus Carlsen' limit 1), 
  (select id from players where name = 'Fabiano Caruana' limit 1), 
  7, 
  '1-0', 
  '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7', 
  '2024-03-17'
);