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
export const titles=['Who wins?','The Chase','The free ride','The group project','Meet Tadej','How early is too early?','Seven against one','Radio silence','Make a deal','Double points','Back to Zürich','Down with 32 km to go','Change your mind?','The final sprint','The verdict'];
export const notes=[
'Start with the clip and stop at the bend. No cycling knowledge required. Pick white or blue. I want one person from each camp to defend that decision. Keep your phone handy. You’ll get one chance to change your mind.',
'Think of the most competitive person in this room. Would you help them catch the leader if you knew they could beat you at the finish? I need two volunteers to show you why that’s a tough call.',
'Have two people stand in line facing an imaginary headwind. The front rider cuts through the air. The one behind saves energy. Swap them. Congratulations, you’re cooperating. You also both want to beat the other person.',
'Take nominations from the room. Who would bring everybody water? Who would spend five hours hiding, then pop out for the group photo? A domestique’s job is to look after the leader. A sprinter saves a short burst for the line. A peloton is the big group.',
'Meet Tadej Pogačar, or Pogi. He’s riding for Slovenia in the lime-green jersey. He’s already won two of the biggest races in cycling this year. If he makes a move, do you spend the energy to follow him right away or wait for someone else to go first?',
'Take guesses before playing either clip. One mile? Five? Fifteen? Play the first move, then the solo move. The difference matters. At 100 km he was bridging to a group, with help from teammate Jan Tratnik. At 51.5 km he was alone.',
'Play the chase. Seven riders are about 40 seconds back. They can share the wind, but only one gets the win. Gold and Blue are rivals. To catch Tadej, someone must chase. The scoring is our party version. Explain the three outcomes. Teams are on the phones, or split the room in half.',
'No talking. Everyone votes for their team. The majority decides. A tied vote goes to a coin flip. In TV mode, have captains write down their moves and show them simultaneously. Select those choices and reveal. No changing an outcome after it’s locked.',
'Give them 30 seconds to make a deal. I will enforce absolutely none of your promises. After the reveal, give the losing team ten seconds to identify whom they hold personally responsible.',
'Double points. Choose a delegate from each team to talk privately. They have 30 seconds. Everyone still gets to vote. Reveal the result, announce the score and ask the winning team if they’d trust each other again.',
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
