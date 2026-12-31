// The cues refer to the official UCI and Giro d'Italia highlight edits, not broadcast time.
const it='9x6Fq4H9ers', ch='USnu3GwGObg';
const clip=(id,start,end,title,caption)=>({id,start,end,title,caption});
export const clips=[
 clip(it,392,396,'The last bend','Two riders take the final bend. White leads. Blue is right on his back wheel. Behind them, the next rider is closing. Who gets there first?'),
 clip(ch,15,38,'The first move','More than 100 km from the line, the rider in green accelerates away from the favorites to catch a group already up the road. That’s another 62 miles of racing.'),
 clip(ch,187,203,'All on his own','With 51.5 km left, Pogačar drops France’s Pavel Sivakov. For the next 32 miles he has nobody to hide behind.'),
 clip(ch,261,271,'The chase forms','With 16 km to go, seven riders come together behind Pogačar. They have about 40 seconds to make up. Any one of them could start the chase.'),
 clip(ch,310,348,'The Zürich finish','The riders start watching each other. Australia’s Ben O’Connor goes for silver. Pogačar rides into Zürich alone, 34 seconds clear of second place.'),
 clip(it,245,265,'The crash','With about 32 km left, Pogačar goes down in a pileup. His white jersey is torn. The front of the race keeps going.'),
 clip(it,275,309,'Back on the bike','His teammates bring him back. He goes straight on the attack. Only Tom Pidcock and Mathieu van der Poel can hold his wheel.'),
 clip(it,331,396,'The last climb','Pogačar shakes off Van der Poel on the last climb. Pidcock hangs on. Out of the last bend, white leads and blue is tucked in behind.'),
 clip(it,396,435,'The sprint','White starts the sprint. Blue comes around him. For a second they look dead even. Pogačar holds on by about half a wheel. White wins!')
];
export const roles=[
 ['Domestique','Always brings the snacks. Rides into the wind for you.'],
 ['Sprinter','Saves it all for the last 15 seconds.'],
 ['Team director','Calls the shots from the passenger seat.'],
 ['Breakaway artist','Disappears before anyone sees them go.']
];
export function gameWinner(scores) {
 const entries=[['Gold',scores.A||0],['Blue',scores.B||0],['Pogi',scores.P||0]];
 const first=Math.max(...entries.map(([,points])=>points));
 const top=entries.filter(([,points])=>points===first).map(([name])=>name);
 if(top.length===3)return 'Three-way tie!';
 return top.length===2?top.join(' and ')+' tie!':top[0]+' wins the game!';
}
export const titles=['Who wins?','The Chase','The free ride','Cast your friends','Meet Tadej','How early is too early?','Seven against one','Radio silence','Open radio','The backroom deal','Back to Zürich','Down with 32 km to go','Change your mind?','The final sprint','The verdict'];
export const notes=[
'Give everyone a moment to pick a nickname the room will recognize. Start with the last bend. Who’s going to win, white or blue? Let one person defend each pick. We’ll come back to this exact moment at the end.',
'Think of the most competitive person in this room. Would you help them catch the leader if you knew they could beat you at the finish? I need two volunteers to show you why that’s a tough call.',
'Have two people stand in line facing an imaginary headwind. The front rider cuts through the air. The one behind saves energy. Swap them. Congratulations, you’re cooperating. You also both want to beat the other person.',
'Who disappears from a party without saying goodbye? There’s your breakaway artist. Have everyone nominate a friend for each job. Give them a moment to finish before revealing all four. These are just for fun. Both teams elect their own directors later.',
'Meet Tadej Pogačar, or Pogi. He’s riding for Slovenia in the lime-green jersey. He’s already won two of the biggest races in cycling this year. If he makes a move, do you spend the energy to follow him right away or wait for someone else to go first?',
'Take guesses before playing either clip. One mile? Five? Fifteen? Play the first move, then the solo move. The difference matters. At 100 km he was bridging to a group, with help from teammate Jan Tratnik. At 51.5 km he was alone.',
'Play the chase. Pogi has 40 seconds on seven riders. Gold and Blue both want to catch him. You can win three points by letting the other team do the work. But if you both try it, he gets all four. He can beat the entire room. In the final round, every point doubles.',
'No talking. Vote privately on your phone. Each team goes with its majority, with a coin flip for ties. In One screen mode, collect secret votes by paper, then enter each team’s decision. Reveal the two moves together.',
'Open the floor for 30 seconds. Try to persuade the other team to chase. You can tell the truth or bluff. When the votes are in, show the moves and take a look at Pogi’s score.',
'Each team elects one director. Give the two directors 30 seconds away from the group. Have them report back and record what each promised. Nobody is bound by the deal. Everyone votes privately, including the directors. Reveal both moves and compare them with the promises.',
'With 16 kilometers left, the gap was about 40 seconds. Four kilometers later it was still 40. Play the finish. Pogačar won by 34 seconds. He was only the third man to win the Giro, the Tour and the world road title in the same year.',
'This is Milan–San Remo in March 2026. Same guy, this time in the rainbow stripes of the world champion. Play the crash. Would you quit, sit in or immediately attack? Take a vote. Play the comeback. Pidcock helps at the front with 22 km left. Van der Poel hangs back.',
'Play the final climb through to the same bend. White is Pogačar, who crashed and did a lot of work. Blue is Tom Pidcock, who is right on his wheel. Let them change their minds. If playing without phones, have people physically switch sides. Lock the vote before the sprint.',
'Let the broadcast do the talking. Play the sprint through the finish. The next screen gives away the result.',
'Read the score, then ask who switched. What changed your mind? Pidcock got the advantage of riding behind Pogačar, and it still came down to half a wheel. Who wants a rematch? Happy New Year!'
];
export const sources=[
 ['UCI · Zürich highlights','https://www.youtube.com/watch?v='+ch],
 ['UCI · World championship report','https://www.uci.org/article/uci-road-and-para-cycling-road-world-champs-pogacars-closing-masterclass/fvr4cXIs9lVch7ZQ7PGCa'],
 ['UCI · The Giro, Tour and world title in one year','https://www.uci.org/article/2025-uci-road-world-championships-pogacar-caps-off-historic-edition/5a3GU8usE7umIXJ7ITE36S'],
 ['Cyclingnews · The chase in Zürich','https://www.cyclingnews.com/races/uci-road-world-championships-2024/elite-men-road-race/live-report/'],
 ['Giro d’Italia · Milan–San Remo highlights','https://www.youtube.com/watch?v='+it],
 ['Milano–Sanremo · Official race report','https://www.milanosanremo.it/en/news/another-step-into-legend-tadej-pogacar-has-won-milano-sanremo-2026/'],
 ['TNT Sports · The finish','https://www.tntsports.co.uk/cycling/milano-sanremo/2026/road-race-men-men-s-road-race-pavia-sanremo_mtc1651565/live-commentary.shtml'],
 ['Eindhoven University · Drafting','https://research.tue.nl/p/en/research-outputs/surprises-in-cycling-aerodynamics']
];
