# Poker Dealer Trainer
Practice-chips-only trainer to learn poker dealing and playing. No real money, no gambling, no accounts.
Games: Texas Hold'em, PLO, Omaha Hi-Lo 8, 7-Card Stud, Stud Hi-Lo, Razz, 2-7 Triple Draw, 5-Card Draw, Short Deck (6+), HORSE.
Rake: `rake = min(floor(pot * pct), cap)`; 0 when no-flop-no-drop and the hand ends preflop. Floor rounding. Odd chips: first winner left of button; hi-lo odd chip to high.
Static site: open index.html. Progress is saved in localStorage.
