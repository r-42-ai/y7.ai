// Built-in starter repertoires (data only). Each entry is ONE PGN game: a main line
// with the opponent's alternatives as variations. The user's side never branches.

const head = (name, color) =>
  `[Event "${name}"]\n[White "${color === 'w' ? 'Repertoire' : 'Opponent'}"]\n` +
  `[Black "${color === 'b' ? 'Repertoire' : 'Opponent'}"]\n[Result "*"]\n\n`;

const entry = (id, name, color, description, moves) =>
  ({ id, name, color, description, pgn: head(name, color) + moves.trim() + '\n' });

export const STARTERS = [
  entry('w-italian', 'Italian Game', 'w',
    'Quiet c3 and d3 set-up: build slowly, castle, then play for d4 or a kingside attack.', `
1. e4 e5 2. Nf3 Nc6 3. Bc4 {Aims at f7 and keeps every plan open.} Bc5
  (3... Nf6 {The Two Knights.} 4. d3 {Guards e4 and avoids the sharp 4.Ng5 lines.} Be7
    (4... Bc5 5. c3 {Back in the main line.})
    5. O-O O-O 6. Re1 d6 7. a4 {Gains space and gives the bishop a retreat on a2.})
  (3... Be7 {The Hungarian Defence: solid but passive.} 4. d4 {Take the centre at once.} d6
    (4... exd4 5. Nxd4 {A free, easy game with more space.})
    5. d5 Nb8 6. Bd3 {Covers e4 and clears c4 for the pawn.} Nf6 7. c4 {A big space advantage.})
4. c3 {Prepares d4 and gives the bishop a home on c2 later.} Nf6 5. d3 {The slow build-up: e4 is safe and nothing hangs.} d6
  (5... O-O 6. O-O d5 {Black opens the centre early.} 7. exd5 Nxd5 8. Re1 {Pressure on e5.} Bg4 9. h3 Bh5 10. Nbd2 {Heading for e4 or f1-g3.})
6. O-O O-O 7. Re1 {Covers e4 so the b1 knight can go d2-f1-g3.} a6 8. Bb3 {Steps out of ...Na5 and ...b5 in advance.} Ba7 9. h3 {Stops ...Bg4 and ...Ng4.} h6 10. Nbd2 {Next Nf1-g3, then d4 when ready.} *
`),

  entry('w-ruy-lopez', 'Ruy Lopez', 'w',
    'Pressure on e5 and the centre: reach the Closed with 9.h3, with answers to the Berlin and Open.', `
1. e4 e5 2. Nf3 Nc6 3. Bb5 {Pressure on the knight that defends e5.} a6
  (3... Nf6 {The Berlin.} 4. O-O Nxe4 5. d4 {Opens the e-file while Black's king is in the middle.} Nd6 6. Bxc6 dxc6 7. dxe5 Nf5 8. Qxd8+ Kxd8 9. Nc3 {Black cannot castle; White has the healthier pawns.})
  (3... Bc5 {The Classical Defence.} 4. c3 {Prepares d4 with a hit on the bishop.} Nf6 5. d4 {The centre arrives with tempo.})
  (3... d6 {The Steinitz Defence.} 4. d4 {Take the centre at once.} Bd7 5. Nc3 Nf6 6. O-O Be7 7. Re1 {Now e5 really is attacked, so Black must give up the centre.} exd4 8. Nxd4 {More space and easy play.})
4. Ba4 {Keeps the pin idea; 4.Bxc6 dxc6 5.Nxe5 Qd4 wins the pawn back.} Nf6 5. O-O {No need to guard e4: after ...Nxe4 White wins the pawn back with d4.} Be7
  (5... Nxe4 {The Open Variation.} 6. d4 {Open lines before Black castles.} b5 7. Bb3 d5 8. dxe5 Be6 9. Nbd2 {Challenges the strong e4 knight.} Nc5 10. c3 {Keeps the bishop: it can drop back to c2.})
6. Re1 {Guards e4, so now Bxc6 and Nxe5 is a real threat.} b5 7. Bb3 d6
  (7... O-O 8. h3 {Side-steps the Marshall Attack 8.c3 d5.} Bb7
    (8... d6 9. c3 {Back in the main line.})
    9. d3 d6 10. a3 {A safe retreat on a2 for the bishop.})
8. c3 {Prepares d4 and a retreat on c2.} O-O 9. h3 {Stops ...Bg4, which would undermine d4.} Na5
  (9... Nb8 {The Breyer: the knight reroutes to d7.} 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 {Covers e4.} Re8 13. Nf1 {Heading for g3 and the kingside.})
  (9... Bb7 {The Zaitsev.} 10. d4 Re8 11. Nbd2 Bf8 12. a4 {Starts play on the queenside.})
10. Bc2 {Keeps the bishop pair; it points at the kingside from here.} c5 11. d4 {The centre is built.} Qc7 12. Nbd2 {Next Nf1 and Ng3 or Ne3.} *
`),

  entry('w-queens-gambit', "Queen's Gambit", 'w',
    'Pressure on d5 with c4, Nc3 and Bg5: play against the Declined, Accepted, Slav and Albin.', `
1. d4 d5 2. c4 {Offers a wing pawn to pull the d5 pawn away from the centre.} e6
  (2... dxc4 {The Queen's Gambit Accepted.} 3. Nf3 {Stops ...e5.} Nf6 4. e3 {Wins the pawn back with the bishop.} e6 5. Bxc4 c5 6. O-O a6 7. a4 {Stops ...b5.} Nc6 8. Qe2 {Clears d1 for the rook.} cxd4 9. Rd1 Be7 10. exd4 {An isolated pawn, but free and active pieces.} O-O 11. Nc3)
  (2... c6 {The Slav.} 3. Nf3 Nf6 4. Nc3 dxc4
    (4... e6 {The Semi-Slav.} 5. e3 Nbd7 6. Bd3 dxc4 7. Bxc4 b5 8. Bd3 {The Meran: next O-O and e4.})
    5. a4 {Stops ...b5, so the c4 pawn falls.} Bf5 6. e3 e6 7. Bxc4 Bb4 8. O-O O-O 9. Qe2 {Prepares e4.})
  (2... e5 {The Albin Counter-Gambit.} 3. dxe5 d4 4. Nf3 {Not 4.e3 because of 4...Bb4+ with a nasty trap.} Nc6 5. g3 {The bishop on g2 aims at the queenside.})
3. Nc3 Nf6 4. Bg5 {Pins the knight that defends d5.} Be7 5. e3 O-O 6. Nf3 h6
  (6... Nbd7 {The Orthodox Defence.} 7. Rc1 {The rook belongs on the c-file.} c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O Nxc3 12. Rxc3 {More space and a lead in development.})
7. Bh4 {Keeps the pin.} b6
  (7... Ne4 {Lasker's Defence: Black trades pieces to free his game.} 8. Bxe7 Qxe7 9. Rc1 c6 10. Bd3 Nxc3 11. Rxc3 dxc4 12. Bxc4 Nd7 13. O-O {A small, lasting space edge.})
8. cxd5 {Fixes the pawns before the bishop reaches b7.} Nxd5 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 {Pressure down the half-open c-file.} Be6 12. Qa4 {An active queen: pressure on the queenside before ...c5 comes.} c5 13. Qa3 {Pins the c5 pawn against the queen on e7.} *
`),

  entry('w-london', 'London System', 'w',
    'The same solid set-up against almost everything: Bf4, e3, c3, Nf3, Nbd2 and Bd3.', `
1. d4 d5
  (1... Nf6 2. Bf4 g6 {The King's Indian set-up.}
    (2... d5 3. e3 {Back in the main line.})
    3. e3 Bg7 4. Nf3 O-O 5. Be2 {On e2 the bishop is not hit by ...e5-e4.} d6 6. h3 {A retreat on h2 if ...Nh5 comes.} Nbd7 7. O-O {Solid: next c4 or c3 and play on the queenside.})
2. Bf4 {The bishop comes out before e3 shuts it in.} Nf6
  (2... c5 {The early challenge.} 3. e3 Nc6
    (3... cxd4 4. exd4 Nc6 5. c3 {A good Exchange Caro-Kann structure with the bishop already out.})
    4. c3 {Supports d4.} Nf6 5. Nd2 {Ready to answer ...Qb6 with Qb3.} e6
      (5... Qb6 6. Qb3 {Covers b2; if Black takes on b3, axb3 opens the a-file for the rook.})
    6. Ngf3 {Back in the main line.})
3. e3 e6
  (3... c5 4. c3 Nc6 5. Nd2 {The same position as after 2...c5 3.e3 Nc6 4.c3 Nf6 5.Nd2.})
4. Nf3 c5
  (4... Bd6 5. Bg3 {Lets Black trade on g3: hxg3 opens the h-file.})
5. c3 {The London triangle c3, d4, e3.} Nc6 6. Nbd2 Bd6 7. Bg3 {Keeps the bishop; a trade on g3 opens the h-file.} O-O
  (7... Bxg3 8. hxg3 {The open h-file gives attacking chances.})
8. Bd3 {Aims at h7.} b6 9. Ne5 {The London outpost; f4 can follow.} *
`),

  entry('b-e5', 'Open Games with 1...e5', 'b',
    'Classical and sound: ...Bc5 against the Italian and the Morphy main line against the Ruy Lopez.', `
1. e4 e5 2. Nf3
  (2. f4 {The King's Gambit.} exf4 {Take it.} 3. Nf3
    (3. Bc4 Nf6 4. Nc3 c6 {Prepares ...d5 with tempo on the bishop.})
    3... d5 {Gives the pawn back for fast development.} 4. exd5 Nf6 5. Bc4 Nxd5 {Developed, no weaknesses, and still a pawn up for now.})
2... Nc6 3. Bb5
  (3. Bc4 {The Italian.} Bc5 4. c3
    (4. d3 Nf6 5. c3 d6 {The same position as after 4.c3 Nf6 5.d3 d6.})
    4... Nf6 {Hits e4 before White gets d4 in comfortably.} 5. d3
    (5. d4 exd4 6. cxd4
      (6. e5 d5 {The key counter: hit the bishop instead of moving the knight.} 7. Bb5 Ne4 8. cxd4 Bb6)
      6... Bb4+ {The check breaks up the centre.} 7. Bd2
      (7. Nc3 Nxe4 8. O-O Bxc3 9. d5 Bf6 10. Re1 Ne7 11. Rxe4 d6 {A pawn up and solid. On 12.Bg5 Bxg5 13.Nxg5 play 13...h6, not 13...O-O 14.Nxh7.})
      7... Bxd2+ 8. Nbxd2 d5 {Strikes back in the centre at once.} 9. exd5 Nxd5 {White has an isolated d-pawn.})
    5... d6 6. O-O O-O 7. Re1 a6 {Makes a home on a7 for the bishop.} 8. Bb3 Ba7)
  (3. Nc3 {The Four Knights.} Nf6 4. Bb5
    (4. d4 exd4 5. Nxd4 Bb4 {Pins the knight and hits e4.} 6. Nxc6 bxc6 7. Bd3 d5 8. exd5 cxd5 9. O-O O-O {Free play for the pieces.})
    (4. Bc4 Nxe4 {The fork trick.} 5. Nxe4 d5 {Wins the piece back with a fine centre.})
    4... Bb4 {Copies White and aims at e4.} 5. O-O O-O 6. d3 d6 7. Bg5 Bxc3 8. bxc3 Qe7 {Breaks the pin: next ...Nd8 and ...Ne6.})
  (3. d4 {The Scotch.} exd4 4. Nxd4 Bc5 {Develops with an attack on d4.} 5. Be3
    (5. Nxc6 Qf6 {Threatens mate on f2 first.} 6. Qd2 dxc6 {Open lines for both bishops.})
    (5. Nb3 Bb6)
    5... Qf6 {More pressure on d4.} 6. c3 Nge7)
3... a6 {Asks the bishop: take or retreat.} 4. Ba4
  (4. Bxc6 {The Exchange Variation.} dxc6 5. O-O
    (5. Nxe5 Qd4 {Forks knight and e4.} 6. Nf3 Qxe4+ {The pawn is back.})
    5... f6 {Guards e5 solidly.} 6. d4 exd4 7. Nxd4 c5 8. Nb3 Qxd1 9. Rxd1 Bg4 {The bishop pair makes up for the doubled pawns.})
4... Nf6 5. O-O
  (5. d3 b5 6. Bb3 Be7 7. O-O d6 {The same position as after 5.O-O Be7 6.d3 b5 7.Bb3 d6.})
5... Be7 {Closes the e-file, so now ...Nxe4 is a real threat.} 6. Re1
  (6. d3 b5 7. Bb3 d6)
6... b5 7. Bb3 d6 {Guards e5 and frees the c8 bishop.} 8. c3 O-O 9. h3 Na5 {Chases the bishop and frees the c-pawn.} 10. Bc2 c5 {Space on the queenside.} 11. d4 Qc7 {Holds e5 firmly.} *
`),

  entry('b-caro-kann', 'Caro-Kann Defence', 'b',
    'Solid ...c6 and ...d5: get the light bishop out before ...e6, then hit the centre with ...c5.', `
1. e4 c6
2. d4
  (2. Nc3 d5 3. Nf3 {The Two Knights.} Bg4 4. h3 Bxf3 5. Qxf3 e6 {A solid wall; the bad bishop is gone.})
2... d5 3. Nc3
  (3. Nd2 dxe4 {The same thing: 4.Nxe4 is the main line.})
  (3. e5 {The Advance.} Bf5 {The bishop gets out before ...e6.} 4. Nf3
    (4. Nc3 e6 5. g4 Bg6 6. Nge2 c5 {Hit the centre while White lunges on the wing.})
    (4. h4 h5 {Stops g4 and fixes the h-pawn.})
    (4. Bd3 Bxd3 5. Qxd3 e6 {White's good bishop is gone; ...c5 comes next.})
    4... e6 5. Be2 c5 {The standard break against the pawn chain.} 6. Be3 cxd4 7. Nxd4 Ne7 {Heading for c6 or f5.})
  (3. exd5 cxd5 4. Bd3
    (4. c4 {The Panov Attack.} Nf6 5. Nc3 e6 6. Nf3 Be7 7. cxd5 Nxd5 {Blockades the isolated pawn.} 8. Bd3 Nc6 9. O-O O-O)
    4... Nc6 {Hits d4 at once.} 5. c3 Nf6 6. Bf4 Bg4 {The bishop gets out before ...e6.} 7. Qb3 Qd7 {Guards b7 and keeps everything together.})
3... dxe4 4. Nxe4 Bf5 {The Classical: develops with tempo on the knight.} 5. Ng3 Bg6 6. h4 h6 {Makes room for the bishop on h7.} 7. Nf3 Nd7 {Stops Ne5.} 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 {Rock solid: next ...Ngf6, ...Be7 and castle.} *
`),

  entry('b-french', 'French Defence', 'b',
    'Solid ...e6 and ...d5: attack the d4 pawn with ...c5, ...Nc6 and ...Qb6.', `
1. e4 e6 2. d4 d5 3. Nc3
  (3. e5 {The Advance.} c5 {Attack the base of the chain at once.} 4. c3 Nc6 5. Nf3 Qb6 {A third attacker on d4.} 6. a3
    (6. Be2 cxd4 7. cxd4 Nh6 {Heading for f5 to hit d4 again.})
    (6. Bd3 cxd4 7. cxd4 Bd7 {Not 7...Nxd4 8.Nxd4 Qxd4 9.Bb5+ and the queen is lost.})
    6... Nh6 7. b4 cxd4 8. cxd4 Nf5 {Now d4 is under real pressure.})
  (3. Nd2 {The Tarrasch.} c5 4. exd5
    (4. Ngf3 cxd4 5. exd5 Qxd5 {Back in the main Tarrasch line.})
    4... Qxd5 {Avoids an isolated pawn.} 5. Ngf3 cxd4 6. Bc4 Qd6 7. O-O Nf6 8. Nb3 Nc6 9. Nbxd4 Nxd4 10. Nxd4 a6 {Stops Nb5 and prepares ...Qc7.})
  (3. exd5 {The Exchange.} exd5 4. Nf3
    (4. Bd3 Bd6 5. Nf3 Nf6)
    4... Nf6 5. Bd3 Bd6 6. O-O O-O {Level and easy to play: develop and fight for the e-file.})
3... Nf6 {The Classical.} 4. e5
  (4. Bg5 Be7 {Breaks the pin.} 5. e5 Nfd7 6. Bxe7 Qxe7 7. f4 O-O 8. Nf3 c5 {The French break; ...Nc6 and ...f6 follow.})
4... Nfd7 5. f4 c5 {Hits d4 at once.} 6. Nf3 Nc6 7. Be3 cxd4 8. Nxd4 Bc5 {Pressure on d4.} 9. Qd2 O-O 10. O-O-O a6 {Prepares ...b5 and a queenside attack.} *
`),

  entry('b-sicilian', 'Sicilian Najdorf', 'b',
    'The Najdorf: ...a6, then ...e5 or ...e6 and queenside play with ...b5.', `
1. e4 c5 2. Nf3
  (2. d4 cxd4 3. c3 {The Smith-Morra Gambit.} Nf6 {Declines the pawn and steers into the Alapin.} 4. e5 Nd5 {The same position as after 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4.})
  (2. c3 {The Alapin.} Nf6 {Hits e4 before d4 is ready.} 3. e5 Nd5 4. d4 cxd4 5. Nf3
    (5. cxd4 d6 6. Nf3 Nc6)
    5... Nc6 6. cxd4 d6 {Challenges the e5 pawn.})
  (2. Nc3 {The Closed Sicilian.} d6 3. g3
    (3. f4 {The Grand Prix Attack.} Nc6 4. Nf3 g6 5. Bc4 Bg7 6. O-O e6 {Blunts the bishop on c4.})
    (3. Nf3 Nf6 4. d4 cxd4 5. Nxd4 a6 {The Najdorf again.})
    3... Nc6 4. Bg2 g6 5. d3 Bg7 6. f4 e6 7. Nf3 Nge7 {On e7 the knight does not block the bishop or the f-pawn.} 8. O-O O-O)
2... d6 3. d4
  (3. Bb5+ {The Moscow.} Bd7 4. Bxd7+ Qxd7 5. O-O Nc6)
3... cxd4 4. Nxd4
  (4. Qxd4 Nc6 {Gains time on the queen.} 5. Bb5 Bd7 6. Bxc6 Bxc6 {The bishop pair in return for White's lead in development.})
4... Nf6 {Makes White defend e4 with the knight, so c4 is no longer possible.} 5. Nc3 a6 {The Najdorf: keeps pieces out of b5 and prepares ...e5 or ...b5.} 6. Be3
  (6. Bg5 e6 7. f4 Be7 {Breaks the pin.} 8. Qf3 Qc7 9. O-O-O Nbd7)
  (6. Be2 e5 7. Nb3 Be7 8. O-O O-O 9. Be3 Be6 {Fights for the d5 square.})
  (6. Bc4 e6 {Blunts the bishop.} 7. Bb3 b5 8. O-O Be7)
6... e5 {Gains space and drives the knight back.} 7. Nb3 Be6 8. f3 Be7 9. Qd2 O-O 10. O-O-O Nbd7 11. g4 b5 {Both sides attack: Black comes with ...b4.} *
`),

  entry('b-qgd', "Queen's Gambit Declined", 'b',
    'Hold d5 with ...e6, develop simply, castle, then free the game with ...b6 or ...c5.', `
1. d4 d5 2. c4
  (2. Bf4 {The London.} Nf6 3. e3 c5 {Challenge the centre at once.} 4. c3 Nc6 5. Nd2 e6 6. Ngf3 Bd6 {Offers a trade of White's best piece.} 7. Bg3 O-O 8. Bd3 b6 {Next ...Bb7 with a good game.})
  (2. Nf3 Nf6 3. Bf4
    (3. c4 e6 4. Nc3 Be7 {Back in the Queen's Gambit: the same as 2.c4 e6 3.Nc3 Nf6 4.Nf3 Be7.})
    3... c5 4. e3 Nc6 5. c3 e6 6. Nbd2 Bd6 {The same set-up as against 2.Bf4.})
2... e6 3. Nc3
  (3. Nf3 Nf6 4. Nc3 Be7 {The same position as after 3.Nc3 Nf6 4.Nf3 Be7.})
3... Nf6 4. Bg5
  (4. cxd5 {The Exchange Variation.} exd5 5. Bg5 c6 6. e3 Be7 7. Bd3 O-O 8. Qc2 Nbd7 9. Nf3
    (9. Nge2 Re8 10. O-O Nf8)
    9... Re8 10. O-O Nf8 {Covers h7; the knight can go on to g6 or e6.})
  (4. Nf3 Be7 5. Bf4
    (5. Bg5 O-O {After 6.e3 it is the main line.})
    5... O-O 6. e3 c5 {The freeing break against Bf4.} 7. dxc5 Bxc5 8. Qc2 Nc6 9. a3 Qa5)
4... Be7 {Breaks the pin.} 5. e3 O-O 6. Nf3 h6 7. Bh4
  (7. Bxf6 Bxf6 8. Rc1 c6 9. Bd3 Nd7 {Solid; ...dxc4 and ...e5 will free the game.})
7... b6 {The Tartakower: the bishop goes to b7.} 8. cxd5
  (8. Be2 Bb7 9. Bxf6 Bxf6 10. cxd5 exd5)
  (8. Bd3 Bb7 9. O-O Nbd7)
8... Nxd5 {Trades pieces to ease the defence.} 9. Bxe7 Qxe7 10. Nxd5 exd5 11. Rc1 Be6 {Guards d5; ...c5 comes next.} *
`),

  entry('b-kings-indian', "King's Indian Defence", 'b',
    'Let White build a centre, then strike with ...e5 and attack on the kingside with ...f5.', `
1. d4 Nf6 2. c4 g6 3. Nc3
  (3. Nf3 Bg7 4. g3 {The Fianchetto Variation.}
    (4. Nc3 d6 5. e4 O-O {Back in the main line.})
    4... O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5 8. e4 c6 {Covers d5 and frees the queen.})
3... Bg7 4. e4 d6 5. Nf3
  (5. f3 {The Saemisch.} O-O 6. Be3 e5 7. d5
    (7. Nge2 c6 8. Qd2 Nbd7)
    7... Nh5 {Clears the way for ...f5.} 8. Qd2 f5)
  (5. f4 {The Four Pawns Attack.} O-O 6. Nf3 c5 {Hit the big centre at once.} 7. d5 e6 8. Be2 exd5 9. cxd5 Bg4 {Ready to take on f3: that knight supports White's e4-e5 push.})
5... O-O 6. Be2 e5 {The pawn is safe: 7.dxe5 dxe5 8.Qxd8 Rxd8 9.Nxe5 Nxe4.} 7. O-O
  (7. dxe5 dxe5 8. Qxd8 Rxd8 9. Bg5 Re8 {Equal; Black aims for ...c6 and the d4 square.})
  (7. d5 {The Petrosian.} a5 {Secures c5 for a knight.} 8. Bg5 h6 9. Bh4 Na6)
  (7. Be3 Ng4 {Chases the bishop.} 8. Bg5 f6)
7... Nc6 {Forces White to decide in the centre.} 8. d5 Ne7 9. Ne1
  (9. b4 {The Bayonet Attack.} Nh5 10. Re1 f5)
9... Nd7 {Clears the f-pawn.} 10. Be3
  (10. Nd3 f5 11. Bd2 Nf6 12. f3 f4 {Closes the centre; ...g5 and ...g4 follow.})
10... f5 11. f3 f4 {Gains space with tempo.} 12. Bf2 g5 {The pawn storm: ...Ng6, ...Rf7, ...h5 and ...g4.} *
`),

  entry('b-slav', 'Slav Defence', 'b',
    'Support d5 with ...c6, take on c4 at the right moment and develop the bishop to f5.', `
1. d4 d5 2. c4 c6 3. Nf3
  (3. Nc3 Nf6 4. Nf3
    (4. e3 e6 {Not 4...Bf5 here: 5.cxd5 cxd5 6.Qb3 hits b7 and d5 together.})
    4... dxc4 {The main line again.})
  (3. cxd5 {The Exchange Slav.} cxd5 4. Nc3 Nf6 5. Nf3 Nc6 6. Bf4 Bf5 7. e3 e6 8. Qb3
    (8. Bb5 Nd7 {Covers e5, so Ne5 cannot add to the pin.})
    8... Bb4 {Develops and blocks the b-file, so b7 is safe.})
3... Nf6 4. Nc3
  (4. e3 {The quiet line.} Bf5 5. Nc3
    (5. cxd5 cxd5 6. Qb3 Qc7 {Guards b7.})
    5... e6 6. Nh4
    (6. Bd3 Bxd3 7. Qxd3 Nbd7)
    6... Bg6 7. Nxg6 hxg6 {The open h-file makes up for the bishop.})
4... dxc4 {Takes now: White must spend a move on a4 to win the pawn back.} 5. a4
  (5. e3 b5 6. a4 b4 {Chases the knight and keeps the pawn for now.})
  (5. e4 b5 6. e5 Nd5 {The knight sits well in the centre.})
5... Bf5 {The bishop gets out before ...e6.} 6. e3
  (6. Ne5 Nbd7 7. Nxc4 Qc7 {Prepares ...e5.} 8. g3 e5)
6... e6 7. Bxc4 Bb4 {Pins the knight to hold back e4.} 8. O-O O-O 9. Qe2 Nbd7 10. e4 Bg6 {Solid; pressure stays on e4.} *
`),
];
