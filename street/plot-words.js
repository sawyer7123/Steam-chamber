// Every line anybody says in "trust nobody". Words only: what the lines do is in plot.js.
// {home} your street  {code} your postal code, or your street when we never asked  {st} a street  {x} {y} other gangs  {n} {m} money  {k} a count  {for} {half} how long  {w} something the call fills in
// A reply that starts with + is said with a smile, one that starts with - is said angry. Straight quotes in here turn into curly ones on the screen.

// ---------- who they are ----------
// why somebody comes to your base. {m} = what they hold against you, in their words
export const COMES = {
  said: 'You picked a fight with {him} on the phone.',
  miss: 'You didn’t pick up when {he} called.',
  hung: 'You hung up on {him}.',
  deal: '{He} broke the deal you two had.',
  look: '{He} heard about your new place and sends a few people to see what you have there.',
  lights: '{He} messed with your guns first, and now {he} wants to use that.',
  old: '{He} hasn’t forgotten this: “{m}.”',
  rich: '{He} saw how much cash you keep at home.',
  bored: 'You have no truce with {him}, and {he} felt like a fight.',
};
// when there is nothing to remember yet: after you, either way, with you
export const SIDE = ['{He} doesn’t like you, and that is enough.', 'You two have no history yet.', 'You two get along fine.'];
// what they remember that counts against you
export const SORE = new Set('road mouth brawl ice bill snoop mine soldback ransom better took flat tried sting rat ratx cross sign against passed snitch unpaid wash nokids thief dogmoney cheat bored lied bought bag shovel half frame box plow plaster toaster dance noloan pays0 squeeze boost wheel nocall hangup knees weld ditch nocome accused fired jobno booth marker water bus second'.split(' '));
export const WHO = [
  { name: 'You', short: 'You' },
  { name: 'Dozer McGraw', short: 'Dozer', line: 'Hits first. Explains later.', he: ['he', 'him', 'his'] },
  { name: 'Nikki Frost', short: 'Nikki', line: 'Smiles right up until your power goes out.', he: ['she', 'her', 'her'] },
  { name: 'Duke Borden', short: 'Duke', line: 'Everything has a price. Including you.', he: ['he', 'him', 'his'] },
  { name: 'The Fixer', short: 'The Fixer', line: 'Your guy who knows a guy.', he: ['he', 'him', 'his'] },
  { name: 'Tanya', short: 'Tanya', line: "Runs the rink canteen. Knows everybody's order.", he: ['she', 'her', 'her'] },
  { name: 'Murray', short: 'Murray', line: 'Welds for the oil patch. Says yep.', he: ['he', 'him', 'his'] },
  { name: 'Jas', short: 'Jas', line: 'Drives a gravel truck. Talks like a radio.', he: ['they', 'them', 'their'] },
];
// how they feel about you: from this number up, the word, the tone
export const MOOD = [
  [55, 'Got your back', 'good'],
  [20, 'Likes you', 'good'],
  [-15, 'Watching you', 'flat'],
  [-40, "Doesn't trust you", 'bad'],
  [-70, 'Hates you', 'bad'],
  [-999, 'Wants your head', 'bad'],
];
export const MOOD_FIXER = [
  [55, 'Got your back, mostly', 'good'],
  [15, 'On your side, mostly', 'good'],
  [-20, 'Somewhere in the middle', 'flat'],
  [-999, 'Not taking your calls', 'bad'],
];
export const MOOD_MATE = [
  [55, 'Got your back', 'good'],
  [25, 'With you', 'good'],
  [0, 'Tired of this', 'flat'],
  [-999, 'Not talking to you', 'bad'],
];
// how two gangs get along, seen from the first one
export const BOND = {
  war: { 12: 'At war over the mall parking lot', 21: 'At war. He started it. Mostly', 13: 'Duke owes him a loader', 31: 'Done being polite to him', 23: 'At war over a parking ticket', 32: 'At war. He has it in writing' },
  bad: { 12: 'Checks his breakers a lot', 21: 'Calls him “the big one”', 13: 'Counts his fingers after', 31: 'Hides the good chairs', 23: 'Reads his mail', 32: 'Keeps a hand on his wallet' },
  mid: { 12: 'They nod. Slowly', 21: 'They wave. She means it less', 13: 'They nod over the fence', 31: 'Sells him gravel', 23: 'Smiles at him. Not for long', 32: 'Sends her a card at Christmas' },
  good: { 12: 'She makes him laugh', 21: 'Borrows his loader', 13: 'Plays cards with him', 31: 'Lets him win at cards', 23: 'They split a storage locker', 32: 'They split a storage locker' },
  pact: { 12: 'In a pact. Shook on it twice', 21: 'In a pact. For now', 13: 'In a pact. He signed something', 31: 'In a pact, with a stamp on it', 23: 'In a pact. Nobody believes it', 32: 'In a pact. He has both copies' },
};

// ---------- the calls: what they say, the answers with what they do, and how it goes ----------
export const CALL = {
  // ----- the Fixer -----
  hello: [
    "So you're the one building a fort on {home}. I'm the guy you call. Dozer, Nikki and Duke split this town and nobody sent you a card. How do you want to start?",
    [
      ['Friendly', 'All three warm up a little. +2 favours'],
      ['Loud', '2 extra squads on your next raid'],
      ['Quiet', 'Next street you hit, their guns start dark'],
    ],
    {
      nice: "+Nice. I'll tell them you said hi. I'll tell Dozer slowly.",
      loud: "+Two squads. Friends of my cousin. They don't know what it's about and they don't care.",
      quiet: '+I like you already. I know a guy with bolt cutters. First street you hit, the lights go out.',
    },
  ],
  busy: [
    ["Can't talk. Busy. If anybody asks, I was at the dump all day. You too, maybe.", "Not a good time. Busy. I'm at the dump. If somebody says I'm not, they're wrong, and you were there too.", "I've got to be quick, I'm busy with a thing. For a guy. If it comes up, you saw me at the dump."],
    [
      ['You were at the dump', 'He owes you one. +1 favour'],
      ['Busy with whose money?', 'Toss it out there. He might say'],
      ['Double what they pay', '{n}. He stops being busy'],
    ],
    {
      dump: '+Good memory. I always said that about you.',
      who: "“{x}'s. Fine. It's {x}'s. You'd make a terrible dentist.” He hangs up. You go put a lock on the breaker box.",
      nowho: '“Who\'s asking?” he says. You are. You\'re asking. He hangs up anyway.',
      pay: '+Suddenly my afternoon is wide open.',
    },
  ],
  tip: [
    [
      "My cousin plows {x}'s lot. He counted eleven trucks, all of them warm. You've got a truce with {him}, right? Right.",
      "Funny thing. {x} asked me what time you go to bed. I said never. You might want to not.",
    ],
    [
      ['Ask {x} straight out', 'Listen to how {he} says it'],
      ['Get ready for them', '{n}. Guards up, guns on a backup line'],
      ['Feed {x} a lie', 'Might send {him} to the wrong place'],
    ],
    {},
  ],
  bylaw: [
    "Bylaw's outside measuring your wall. He says it's {k} feet too tall. He also says he likes rye.",
    [
      ['Bottle of rye', '{n}. Nobody raids you for {half}'],
      ["Send him to {x}'s wall", 'They take the traps up. {x} may find out'],
      ["It's a fence. A tall fence", 'Free, unless he writes things down'],
    ],
    {
      rye: "+“Would you look at that. Exactly legal.” He's leaning on your wall now. Heavily. Nobody's allowed to stop out front till he leaves.",
      sent: "+He's been in {x}'s yard for three hours. They dug up every charge so he wouldn't step on one. You can see all the holes.",
      found: "-He told {x} who sent him. He said you were “helpful”.",
      fence: '+“Tall fence,” he writes. He underlines it. He goes home.',
      ticket: '“Tall fence,” he writes. Then he writes {m}, and hands it to you.',
    },
  ],
  frame: [
    "Somebody burned {x}'s truck. {He} thinks it was {y}. It was a bad block heater. Do I say something?",
    [
      ['Let them fight', '{x} and {y} go to war'],
      ['Clear it up', 'Both of them like you more'],
      ['Say it was me', '{y} owes you big. {x} comes for you'],
    ],
    {
      war: "I said nothing. I'm very good at nothing. They're already throwing lawn chairs.",
      clear: '+{x} said sorry to {y}. I have it on video. Nobody will ever believe it.',
      me: "You want me to say WHAT? Okay. {x}'s on the way and {y} is buying you a steak.",
    },
  ],
  truth: [
    [
      "Remember when your lights went out? It wasn't {y}. It was {x}. I have the receipt. I have all the receipts.",
      "About that night with your guns. Everybody said {y}. It was {x}. {He} paid cash and asked for a bag.",
    ],
    [
      ['Show {y} the receipt', '{y} and {x} stop being friends'],
      ['Do {x} the same', 'Next {x} street you hit starts dark'],
      ['Who else pays you?', 'Learn who the Fixer works for'],
    ],
    {
      show: "+{y} read it twice, folded it up and went looking for {x}. I'd stay off 44 Street for a bit.",
      same: "An eye for an eye, a bulb for a bulb. I'll send the same guy. He knows the way to a breaker by now.",
      pays: "Right now? You. And {x}. And {y}, a bit. It's a small town. Somebody has to be in the middle of it.",
    },
  ],
  fix1: [
    "Before you hear it at Timmies: yes, I also do work for {x}. It's a small town. Everybody gets their hair cut by the same guy.",
    [
      ['So what does {x} want?', 'See the traps on the next {x} street'],
      ['Work only for me', '{n}. He stops selling you out'],
      ["You're fired", 'He sulks. {x} hires him full time'],
    ],
    {
      wants: '“More guns on the east side, and a boat.” He thinks about it. “I can only help you with the guns.”',
      only: '+“Only you,” he says. Long pause. “And my aunt.”',
      fired: "-You can't fire me, I don't work here. Nobody works here. That's the whole idea.",
    },
  ],
  miss4: [
    "Three calls. I had your obituary half written. It was nice. I said you were tall. Where were you?",
    [
      ['Night shift', 'He smooths it over with everybody'],
      ["I'm screening my calls", 'The phone stays quiet for a while'],
      ['Read me the obituary', 'He reads it. +1 favour'],
    ],
    {
      shift: "+Night shift. I'll tell them that. Dozer's going to ask which plant. Say “the loud one”.",
      quiet: "Rude, but honest. Fine. I'll only call when something's on fire.",
      read: "+“...and always brought the casserole dish back.” He's a bit choked up. He wrote you a good one.",
    },
  ],
  rich4: [
    "Your vault's so full the door doesn't shut. People are talking. By people I mean me, to people.",
    [
      ['Bury some of it', '{n} goes in the ground. Dig it up later'],
      ['Let them come', 'Your guards are up. So is the gossip'],
      ["Tell them I'm broke", "Might work. You don't look broke"],
    ],
    {
      bury: 'My cousin buried it behind the rink, under a tire. He drew a map. He drew it on his hand.',
      come: '+I told two people. So that\'s everybody. Your guards are sitting up straight for once.',
      broke: "+I told them you pay for gas in quarters. Duke sent a fruit basket. He's really worried.",
      nobody: "I said you were broke. Then your new truck drove by. Then it drove by again.",
    },
  ],
  stash: [
    "That money behind the rink. Good news, it's fine. Bad news, a dog's been burying things right beside it.",
    [
      ['Dig it up now', 'You get {m} back'],
      ['Leave it in', 'Double, if nobody finds it'],
    ],
    {
      dig: '+All there. Plus a boot, two bones and a hockey puck. Keep the puck, it was in with your stuff.',
      more: "+Nobody found it. My cousin even won a bet about it. Here's double. Wash it, it smells like a dog's plan.",
      gone: "So. There's a hole behind the rink. It's a good hole. It's just that there's nothing in it.",
    },
  ],
  raffle: [
    "Meat raffle at the Legion tonight. All three of them in one room, near knives. You going?",
    [
      ['Buy everybody a ticket', '{n}. All three like you more'],
      ['Sit near the back', 'Hear what one of them is planning'],
      ['Skip it. Hit a street', 'Half the guards are at the raffle'],
    ],
    {
      buy: "+Duke won the ham. Nikki won the steaks. Dozer won nothing and is being very brave about it.",
      hear: "{x} was drawing on a napkin. It's your street. {He} spelled it wrong, but it's your street. Now you know who to watch.",
      calm: "You sat there all night. Nobody said a word about you. You were almost hurt.",
      go: "Every guard in town is holding a numbered ticket and praying for pork chops. Go now.",
    },
  ],
  sneaky: [
    "Nobody has a clue it was you. I've got three people in here blaming each other. It's beautiful. You want to do another one?",
    [
      ["Cut {x}'s power", 'Their guns stay dark for 20 seconds'],
      ["Drain {x}'s block heaters", 'Fewer of {his} squads show up'],
      ['Quit while I am ahead', '+2 favours and a clean conscience'],
    ],
    {
      dark: '+You know most people send flowers.',
      heat: "+Minus thirty and eleven dead batteries. They'll be walking. They hate walking.",
      quit: '+Huh. Nobody ever picks that one. Here. You earned it.',
    },
  ],
  trail1: [
    "Found a trailer on a grid road. No plates. Full of pump parts. {n} and it was never here.",
    [
      ['Buy it', "Worth {m} in oil. Somebody's missing it"],
      ['Whose is it?', 'He might tell you. He might cough'],
      ['Not touching it', 'Safe. A little boring'],
    ],
    {
      buy: "Murray cuts the lock. Pump parts, a heater and half a sandwich. You try not to think about whose.",
      whose: "“White. Thirty feet. A dent in it like a big head.” He coughs. “I'm not saying Dozer. I'm coughing.”",
      pass: "Suit yourself. I'll sell it to somebody with less imagination.",
    },
  ],
  trail3: [
    "There was a tracker in that trailer. It's been pinging in your yard. Dozer just bought a phone that can see it.",
    [
      ["Park it at {x}'s place", 'Dozer blames {x}. If nobody sees you'],
      ['Sink it in the dugout', '{n} to do it quietly'],
      ['Drive it to Dozer', "Say you found it. He might buy that"],
    ],
    {
      plant: "+Dozer found his trailer at {x}'s place. He didn't knock. He didn't use the door either.",
      seen: "-Dozer's guy was parked right behind you the whole way. He had his signal light on and everything.",
      sink: "It went down slow. A muskrat lives there now. He's got a heater and half a sandwich.",
      found: "+“You FOUND it?” He's so happy. He hugged you. You can still feel it, and you feel terrible.",
      plates: "-“You found it,” says Dozer. “With your plates on it.”",
    },
  ],
  job4: [
    ["Got one for you. {w} You never heard it from me.", "You busy? Don't be busy. {w}", "Quiet job, loud money. {w}"],
    [
      ["I'll do it", '{n} and {k}. You have {for}'],
      ["Who's paying?", 'He might tell you who is behind it'],
      ['Not my kind of thing', 'No hard feelings'],
    ],
    {
      yes: "+Good. Burn the phone. Not really. They're expensive.",
      who: "“It's {y}'s money,” he says. “Now you know, and now I never told you.” The note's in your jobs if you want it.",
      nowho: "“A friend,” he says. “I've got a lot of friends. Some of them don't know it.” The note's in your jobs.",
      no: "Fair enough. I'll ask the guy with the ponytail.",
    },
  ],
  twist: [
    [
      "About that job. It wasn't who I said. It was {y}. {yHe} says thanks. {yHe} also says there's a video.",
      "Small thing. The guy who paid you for that job? Hat, sunglasses? That was {y}. In a hat.",
    ],
    [
      ['Keep it quiet', '{n}. Nobody else hears'],
      ['Tell {x} myself', '{He} respects it. {y} will not'],
      ['Then I want a bonus', 'Toss-up. {n} more'],
    ],
    {
      quiet: "Done. The video's gone. It was mostly your elbow anyway.",
      tell: "{x} listened to the whole thing. “So it was {y},” {he} says, and goes to get a jacket.",
      bonus: "+{y} laughed and paid. “That's what I'd have done,” {yhe} says. Not sure that's good.",
      nobonus: "{y} says the bonus is that nobody's seen the video.",
    },
  ],

  // ----- Dozer -----
  peace1: [
    [
      "My knuckles hurt. {for}, nobody hits nobody. I say it, I mean it. You say it, you better mean it.",
      "I'm tired. You're tired. Kyle's always tired. {for}, no fighting. Yes or no. I'm not good at the middle.",
      'Mom says I have to be nice to somebody this week. I picked you. {for}, no hitting. Yes or no.',
    ],
    [
      ['Deal', 'Truce with Dozer for {for}'],
      ["Pay me and it's a deal", 'Might get you {n} on top'],
      ['No chance', 'No truce. He warms up the loader'],
    ],
    {
      yes: '+Good. I told my guys. I told them twice, because of Kyle.',
      paid: "You want money to NOT get hit? Hm. That's kind of smart. Okay. Deal.",
      nopay: "-I'm offering you peace and you hand me a bill? No. Bye.",
      nah: "Ha! Okay. I'll bring the loader.",
    },
  ],
  gang1: [
    ["{x} parked on my lawn. On the LAWN. I'm going over there. Next one of {his} streets you hit, I'm beside you.", "{x} said my loader's ugly. In front of the loader. Pick one of {his} streets. Any street. I'll be right beside you."],
    [
      ["I'm in", '{k} Dozer squads on your next {x} raid'],
      ['Only if you pay', 'Might get you {n} on top'],
      ['Warn {x}', '{He} owes you. Dozer might hear'],
    ],
    {
      in: "+Good. Don't start without me. Actually start, I'm always late.",
      paid: "{n}. That's gas money and a sandwich. Now get in the truck.",
      nopay: '-I ask you to a fight and you send a BILL. Forget it.',
      warn: "{x} moved some trucks and said nothing. Dozer's looking for whoever told. He's starting with Kyle.",
      caught: '-{x} said thank you. Out loud. With Kyle standing right there.',
    },
  ],
  toll: [
    ["You drove four trucks down my street. I counted, it was four. Toll is {n}. Pay it or I come get it.", "That was you on my street. Nobody drives my street for free. Mom pays. Toll's {n}, or I come get it."],
    [
      ['Pay the toll', '{n}. Dozer calms down'],
      ['Come get it', "He might. He likes you more for it"],
      ['Race you for it', 'Win {n}, or pay him double'],
    ],
    {
      pay: "+He counts it twice, out loud, and gets two different numbers. “We're good.”",
      come: '-“Okay,” he says. Not angry. You hear a loader start.',
      stay: '+“Ha. Okay. You got a mouth on you.” He sounds pleased.',
      win: '+Light to light on 44 Street. He hooks a snowbank at the turn. He pays, and asks what you did to your truck.',
      lose: "Light to light on 44 Street. He doesn't brake for lights. You pay double.",
    },
  ],
  brawl: [
    "My guy against your guy. Mall parking lot, nine tonight. {n} says mine goes home standing. You in, or you washing your hair?",
    [
      ['Send Murray', 'Win or lose {n}'],
      ['Go yourself', 'Win {m}, or the whole town sees it'],
      ['Ice his side of the lot', 'Win {n}. Bad if he looks down'],
    ],
    {
      mw: '+Murray hit him once, said “yep”, and went back to his truck.',
      ml: "Murray's lying down by the cart return. He says he's comfortable.",
      yw: "+You won with a headlock and a Timmies lid. Dozer's telling everybody. Proudly, for some reason.",
      yl: 'You lost. Somebody filmed it. Somebody was Nikki.',
      iw: '+His guy went down like a fridge on a ramp. Nobody looked at the bucket.',
      il: "-Dozer looked at the ice. He looked at your bucket. He's not saying anything, and that's the bad part.",
    },
  ],
  furnace: [
    "Mom's furnace quit. It's minus 38. My guys hit things, they don't fix things. You got that welder. Murray. I need Murray.",
    [
      ["Murray's on his way", "Dozer won't forget it"],
      ['Sure, for {n}', 'He pays. He remembers that too'],
      ['Send him to look around', 'See their traps. Mom might notice'],
    ],
    {
      fix: "+Murray fixed it in an hour. She sent him home with a pie and a scarf. Dozer says you're okay.",
      bill: "He pays. Then he puts his mom on the phone. She's not angry. She's disappointed.",
      spy: '+Murray fixed the furnace, ate the pie and drew you a map of every trap on their streets.',
      caught: '-His mom found Murray measuring the yard. She told Dozer. She also took back the pie.',
    },
  ],
  took1: [
    ["{st}. I had a hot tub on {st}. It took six guys to get it in there.", "You took {st}. My hot tub's on {st}. It was still warm. Is it still warm?", "{st} was mine. Fine. It's yours. But the hot tub's not a street thing. The hot tub's a me thing."],
    [
      ['Come get your stuff', 'Dozer cools off about the street'],
      ["It's mine now", 'He rushes over. His streets sit empty'],
      ['Want the street back?', 'Sell it to him for {n}'],
    ],
    {
      tub: '+He sends Kyle and five guys. They say thank you. One of them wipes his boots.',
      mine: '-Silence. Then a splash, because you\'re in the hot tub.',
      sell: "“{n}. For my own street.” He pays it. He says the word “neighbour” like it's a swear.",
    },
  ],
  flat1: [
    ["You knocked down everything. The shed. Who knocks down a shed? There was a canoe in there.", "Went home. There's no home. There's a mailbox. I had a canoe in there. In the home. Not in the mailbox."],
    [
      ['Sorry about the canoe', 'Buy him a new one for {n}'],
      ['Build it better next time', 'He takes that personally'],
      ['I have your canoe', 'Sell it back to him for {n}'],
    ],
    {
      sorry: '+“The old one was green,” he says. You buy a green one. He names it after you. It sinks a little.',
      better: "-“Okay,” says Dozer. “Now I'm gonna come see how yours is built.”",
      shrug: "“Yeah,” he says, after a while. “The roof was a tarp.”",
      ransom: "He pays for his own canoe. He asks if it's okay. The canoe, not you.",
    },
  ],
  lost1: [
    ["That was it? Kyle slept through it. Kyle was ON GUARD and he slept through it.", 'You ran at my gate and then you ran home. Kyle was on guard. Kyle was ASLEEP. You lost to a sleeping Kyle.'],
    [
      ['Tell Kyle good morning', 'Dozer laughs. No hard feelings'],
      ['Double or nothing', 'Beat him next time for {n}, or pay it'],
      ["Which gate's Kyle on?", "He might tell you. He's not subtle"],
    ],
    {
      laugh: "+I told him. He said “morning” back. He's not even joking.",
      bet: "+Deal. I'm putting Kyle on the roof. So he can see it.",
      gate: '+“North one,” says Dozer. Pause. “You\'re good.”',
      nope: "“Nice try,” he says. Kyle's now in charge of nothing.",
    },
  ],
  won1: [
    ["I got in. Your kitchen's nice. I fixed your step on the way out, somebody's gonna fall.", "So I robbed you. You know that. Anyway, your front step's loose. I fixed it. You should've seen me, I went flying."],
    [
      ['Thanks for the step', 'Strange, but he likes you more now'],
      ['You owe me a door', 'He might pay {n}'],
      ['I loosened that step', 'Bold. He laughs or he comes back'],
    ],
    {
      thanks: '+No problem. It was a safety thing.',
      door: "“Fair. A door's a door.” He sends {n} and a door. It's not your door.",
      nodoor: '“You had a door?” he says. He\'s really thinking about it.',
      loose: "+Long silence. “That's good. That's a good one. Kyle! Don't step on the... KYLE.”",
      back: '-“My guy broke his tailbone on that step,” he says. You hear keys.',
    },
  ],
  held1: [
    ["Okay. You held. I don't say this a lot. Good fence.", "I hit your wall with a loader. The loader's sad now. What IS that wall?", "We tried the front. We tried the back. We tried Kyle. Nothing. That's a GOOD fence. I think I left my loader."],
    [
      ['Want the tour?', 'He comes for coffee. He likes you more'],
      ["Your loader's still here", 'Sell it back to him for {n}'],
      ['Tell everybody', 'The others think twice for {half}'],
    ],
    {
      tour: '+He walks around it twice, knocking on things. “Who did your corners?” You talk about corners for an hour.',
      loader: "“How much for my loader,” he says. He's leaning on your fence, out of breath, with his wallet out.",
      tell: "+He does tell everybody. In his version there were a hundred of you and one of them was a bear.",
    },
  ],
  rat1: [
    ["You shook my hand. I don't care about the street. You SHOOK my HAND.", "I told Mom we had a truce. I told her you were good. Now I have to tell her you're not. We SHOOK on it."],
    [
      ["I'm sorry", '{n}. It helps. Not a lot'],
      ['My fingers were crossed', 'He hates it. The others laugh'],
      ['Shake the other one, then', "He's on his way"],
    ],
    {
      sorry: "He takes it. He doesn't shake on it. He keeps his hands in his pockets now.",
      cross: "-“Nobody does that after grade three,” he says. He's right, and he's loud.",
      other: '-“Good idea,” he says. “I\'m gonna use the other one.”',
    },
  ],
  sign1: [
    ["Everybody's reading it. My MOM read it. She laughed. Take it down.", "Kyle read me the sign. Then he read it again, slower. Then Mom called. She's read it too. Take it down."],
    [
      ['It comes down', 'The sign goes. Dozer cools off'],
      ['Your mom has good taste', "It stays. He's on his way"],
      ["I'll add a heart", 'Free. Who knows what he makes of it'],
    ],
    {
      down: '+“Thank you.” He waits. “She wants a picture of it first, though.”',
      mom: '-“She does,” he says. “She raised me.” You hear a loader.',
      heart: "+He's been parked in front of it for ten minutes. He honked twice. It might be working.",
      what: "-“What's the HEART for,” he says. “What's it FOR.”",
    },
  ],
  side1: [
    ["You rode with {x}. I saw you. You had the window down and you were LAUGHING.", "Kyle saw you out with {x}. He said you two were high-fiving. I don't get high fives. I'm RIGHT here."],
    [
      ['It was only business', 'He grumbles and lets it go'],
      ["I'd ride with you too", '{k} Dozer squads on your next {x} raid'],
      ['{x} pays better', 'He pays {n}, or he blows up'],
    ],
    {
      biz: '“Business,” says Dozer. “With the WINDOW down.”',
      ride: '+“Yeah?” Pause. “Okay. But I pick the music.”',
      more: 'He throws an envelope over your fence. He throws it hard.',
      blow: '-“Then go ask {x} for a ride home,” he says.',
    },
  ],
  feud1: [
    "Me or {x}. Pick. I'm not mad yet, I'm asking.",
    [
      ['You', 'Dozer is happy. {x} hears about it'],
      ['{x}', '{He} is happy. Dozer heard you fine'],
      ['Whoever pays more', '{n} from both. Never let them compare'],
    ],
    {
      you: "+Good. I told them you'd say that. I bet Kyle's lunch on it.",
      them: '-“Okay,” he says. “Okay.” He hangs up. He calls back so he can hang up harder.',
      both: 'Two envelopes by supper. One has a coffee ring on it. You tell no one. You tell NO ONE.',
    },
  ],
  doubt1: [
    ["Heard what you did to {x}. I got you down for a truce. Kyle wants to know if he should use a pencil.", "You did {x} dirty. I don't love {him}. But now I'm looking at OUR deal. Kyle's writing it up. Pen or pencil?"],
    [
      ["We're good, you and me", '{n} says you mean it'],
      ['{x} had it coming', 'He nods, or he moves his trucks'],
      ['Use a pencil', "Honest. He'll be ready for you"],
    ],
    {
      good: '+“Okay.” He counts it. “Kyle, use the pen.”',
      nod: '“Yeah,” he says. “{x} kind of did.”',
      move: '-“That\'s what I\'d say too,” he says. “If I did it.” He parks a loader across his gate.',
      pencil: "“Huh,” says Dozer. “That's the first straight thing anybody's said all week.”",
    },
  ],
  beg1: [
    "I'm down to {k} streets. One of them is a car wash. Spot me {n} and I don't forget it.",
    [
      ['Here you go', 'You get {m} back. Probably'],
      ['Sell me a street instead', '{n}. You get {st}'],
      ['Wash some cars', "He won't forget that either"],
    ],
    {
      lend: "+He doesn't say anything for a bit. “I got something in my eye,” he says. “It's the car wash.”",
      street: "“{st},” says Dozer. “There's a good tree on that one.” He takes the money and doesn't look at the tree.",
      wash: '-“I did,” he says. “I washed four. One of them was yours.”',
    },
  ],
  peewee: [
    "My under-nines need jerseys. {n}. Your name goes on the back. Say no to the kids, go ahead.",
    [
      ['Buy the jerseys', '{n}. Dozer loves you for it'],
      ['Half, and no name on it', '{m}. Fair enough'],
      ['Tell them to shovel snow', "Free. You'll hear about it"],
    ],
    {
      buy: '+Fourteen little kids skate out with your street on their backs. They lose nineteen to one. It was great.',
      half: 'The jerseys have numbers but no sleeves. “It\'s a look,” says Dozer. He\'s fine with it.',
      no: "-Nine under-nines are in your driveway with hockey sticks. They're not shovelling.",
    },
  ],
  kyle: [
    "You want Kyle? He's strong. He's on time. I'm not saying there's a catch. I'm saying his mom calls a lot.",
    [
      ['Send Kyle over', "1 extra squad next raid. It's Kyle"],
      ['Tell him {x} is hiring', '{His} guards get a lot slower'],
      ['Keep Kyle', 'Dozer sighs. Kyle is happy'],
    ],
    {
      take: "+Kyle shows up with a lunch box and a sledgehammer. He's not sure which one's for what.",
      send: "+{x} put Kyle on the gate. Now the gate's open and nobody can say why.",
      keep: '“No, that\'s fair,” says Dozer. Behind him you hear Kyle go “YES”.',
    },
  ],
  loader: [
    "The loader's in the dugout. Don't laugh. I need a winch and somebody who won't tell Nikki.",
    [
      ['Bring the winch', 'Dozer owes you one'],
      ['Bring the winch and Nikki', "She loves it. He won't"],
      ['Pull it out, borrow it', '2 extra squads next raid. He sulks'],
    ],
    {
      winch: "+It comes out backwards with a fish in it. “We don't talk about the fish,” says Dozer.",
      nikki: "-Nikki brought a lawn chair. Dozer isn't talking. He's just looking at you and dripping.",
      borrow: "“One day,” he says. “And you fill it.” It has a heated seat. You may never give it back.",
    },
  ],
  trail2: [
    "Somebody stole my trailer. White, thirty feet, dent shaped like my head. You see it?",
    [
      ['I have it. Here', "You're out {m}. He'll never forget it"],
      ['Never saw it', 'You keep it. And the worry'],
      ['{x} has one like that', 'He goes after {him}. Lies get out'],
    ],
    {
      back: '+He checks the dent against his head. It fits. He hugs Murray, because Murray was closest.',
      no: "“Okay,” he says. “It's got one of those tracker things, but I don't know how it works.”",
      blame: '“{x},” he says. You hear nine truck doors. You feel bad for about a minute.',
    },
  ],
  dog1: [
    "Somebody took Bucket. My dog. Big, brown, one ear. If it was you I'm driving the loader through your house.",
    [
      ["I'll help you look", "He won't forget it"],
      ['Ask Nikki', 'A war, if you are wrong. Or right'],
      ["What's the reward?", "{n} if you find him. He hates that"],
    ],
    {
      help: '+Two hours on grid roads yelling “BUCKET”. People wave. Nobody saw him. Dozer says you can stop now. You don\'t.',
      ask: "“NIKKI,” he says. It's not an answer. It's more of a direction.",
      reward: '-“You\'re charging me for my DOG.” Long breath. “Fine. {n}.”',
    },
  ],
  dog3: [
    "Bucket's home. He walked. He smells like ketchup chips and he's wearing a SCARF. Who had him?",
    [
      ['Nikki', 'They go to war. She knows who told'],
      ['No idea', 'Nikki owes you one'],
      ['I knitted it', 'He loves it, or he knows better'],
    ],
    {
      nikki: '-“I KNEW it. He keeps looking at vans.” Nikki texts you one word: “wow.”',
      no: '“Huh,” he says. You hear Bucket open a bag of chips.',
      knit: "+“It's nice,” he says. “It's a nice scarf.” You've made your life harder, but he's happy.",
      cant: "-“Kyle says you can't knit.” You can't. Kyle's right about one thing a year.",
    },
  ],
  poker1: [
    "Poker in my shop. Me, Duke, a guy named Short Larry. Buy-in's {n}. No crying, no Nikki, she counts.",
    [
      ['Deal me in', 'Win {m} or lose {n}'],
      ['Bring Nikki', 'She counts for you. They might notice'],
      ['Let Dozer win', '{n}. He tells everybody. He loves it'],
    ],
    {
      win: '+Two pair and a straight face. Dozer says he\'s good for it. Short Larry hasn\'t stood up once, so nobody knows.',
      lose: 'Short Larry had the jacks. Short Larry always has the jacks.',
      nw: "+“I'm a cousin,” says Nikki, in a moustache. You win every hand. She takes a third, and keeps the moustache.",
      nl: '-Duke looks at the moustache for one second. “Good evening, Miss Frost.” Everybody stands up but Larry.',
      let: "+He shows everybody his cards. He shows the dog. He says it's okay, you'll get better.",
    },
  ],
  poker2: [
    "About the {n} from cards. I don't have it. I have a truck.",
    [
      ["I'll take the truck", '1 extra squad on your next 2 raids'],
      ['Forget it. You owe me', 'He hates owing. He likes you more'],
      ['I want the money', '{n}, and a bad mood'],
    ],
    {
      truck: "+It's orange. It has one door. It goes through a garage like the garage isn't there.",
      owe: '+“I don\'t like owing,” he says. “I\'m gonna pay this back so hard.”',
      cash: "It comes in a margarine tub. It's all fives. One of them is a coupon.",
    },
  ],
  cut1: [
    ["Deal's off. I'm telling you to your face because that's how I was raised. I'm leaving in five minutes. Less. Kyle's driving.", "Mom says you have to tell a person. So I'm telling a person. Deal's off. I'm in the truck. It's running."],
    [
      ['Thanks for telling me', 'He still comes. You get more time'],
      ['What would stop you?', '{n} might do it'],
      ["I'm already outside", "Your guards are up. He's thrilled"],
    ],
    {
      thanks: '“Well. You\'re welcome.” He\'s stuck for a second. “Okay. See you soon.”',
      stop: '+“That\'d do it,” he says, after a while. You hear him telling everybody to get out of the truck.',
      nostop: '-“No,” he says. “I already got my boots on.”',
      out: "+“You're OUTSIDE?” He's so happy. “Kyle! They're outside! Bring the big one!”",
    },
  ],
  job1: [
    ["I can't do this one. They know my truck. Everybody knows my truck. {w}", "I'm whispering because it's a secret. {w} I'd go, but my truck has my name on it. Big."],
    [
      ["I'll do it", '{n} and {k}. You have {for}'],
      ["What did {x} do to you?", 'He tells you. At length'],
      ['Do it yourself', "He'll remember that"],
    ],
    {
      yes: "+Good. Don't tell anybody it was me. I'm telling you that because I keep telling people.",
      why: "It's twenty minutes long and it starts with a barbecue. He's right to be mad, though. The note's in your jobs.",
      no: '-“I WOULD,” says Dozer. “They know the TRUCK.”',
    },
  ],
  friend1: [
    "We're at your fence. Not for that. {x}'s coming for you and I was in the area. Where do you want us?",
    [
      ['Front gate', 'His guys stand with yours'],
      ['In the garage. Quiet', "{x} walks into it. If Dozer's quiet"],
      ['I can handle it', "He respects that. He's still worried"],
    ],
    {
      gate: '+He brought chairs. He brought SOUP. Your guards have never stood so straight.',
      garage: "+Nine big guys in a dark garage, holding their breath. Somebody says “shh”. It's Dozer. He's the one talking.",
      horn: 'Kyle sat on the horn. {x} knows where everybody is now. At least you\'ve got more of them.',
      alone: "“Okay,” he says. He parks across the road anyway, with the lights off. “I'm just sitting here,” he says.",
    },
  ],
  hate1: [
    [
      "I can't sleep. I lie there and think about your gate. Then I think about the loader going through it. Then I sleep great. You up?",
      "I got your picture on my punching bag. It's not a good picture. Kyle drew it. It looks like a potato. I still hit it every day.",
    ],
    [
      ['What would fix this?', '{n}. He lets most of it go'],
      ['Beat me fair and square', 'Beat him next time for {m}, or pay it'],
      ['Come on over, then', "He's on his way. He likes the nerve"],
    ],
    {
      fix: "+You can hear him think. “{n},” he says. “And you say sorry to Kyle too.” You say sorry to Kyle. Kyle cries a bit.",
      bet: '+“Yeah?” You hear boots. “Yeah. Okay. THAT I can sleep on.”',
      come: "-“I'm already dressed,” says Dozer. “I sleep in the boots.”",
    },
  ],
  miss1: [
    "I call. It rings. You don't. Is your thumb broken?",
    [
      ['I was in the shop', 'He gets that. All good'],
      ['I saw it was you', 'Honest. He chews on it'],
      ['Yes. Both thumbs', 'He sends soup, or he catches you'],
    ],
    {
      shop: '+“Oh. Okay. Loud in there, hey.” He\'s fine now. He just wanted to know.',
      saw: "“Hm,” he says. “At least you said it.” He's going to think about this in the truck.",
      soup: '+His mom sent soup. And mitts with no thumbs. She made them fast.',
      liar: "-“I saw you wave at a goose,” he says. “With thumbs.”",
    },
  ],

  // ----- Nikki -----
  peace2: [
    [
      "I need a break from you. {for}, no raids, no lights going out. I'll behave if you behave. Pinky swear?",
      "So I've got a cold and you've got a fence. {for}, nobody sneaks anywhere. I can't be quiet with this nose anyway.",
      "Proposal! {for} of nobody robbing anybody. I get to sleep, you get to keep your stuff. It's basically a gift.",
    ],
    [
      ['Pinky swear', 'Truce with Nikki for {for}'],
      ['What do I get?', 'Might get you {n} on top'],
      ['Never', 'No truce. Buy candles'],
    ],
    {
      yes: "+Pinky sworn. I even uncrossed my fingers. Most of them.",
      paid: "+Ooh, greedy. Sent. You're more fun than you look.",
      nopay: "You priced a pinky swear? Now I don't want it.",
      nah: 'Suit yourself. Do you own candles? Buy candles.',
    },
  ],
  gang2: [
    ["{x} called me “kid”. So. You pick the street, I bring {k} squads and a really good attitude. Want to ruin an evening together?", "I'm bored and {x} just got a new gate. Pick any of {his} streets and I'll bring {k} squads. I already made the playlist."],
    [
      ["I'm in", '{k} Nikki squads on your next {x} raid'],
      ['Only if you pay', 'Might get you {n} on top'],
      ['Warn {x}', '{He} owes you. Nikki might hear'],
    ],
    {
      in: "+Yay. I'll bring snacks. Text me when you're about to do it.",
      paid: "You're charging me for a good time? Fine. I respect it. I hate it.",
      nopay: "No. Now I'm going with somebody fun.",
      warn: "{x} put up a second fence. Nikki says somebody talked. She's looking at everybody. She winks at everybody.",
      caught: "-It was you. I told everybody a different street. It's a system.",
    },
  ],
  took2: [
    ["You took {st}. I left the oven on in there. Also a camera. Two cameras. Wave.", "{st}, hey? You're standing in front of my good camera. No, left. Other left. Now wave.", "Quick question about {st}. Do you like being on TV? Because you're on TV. It's a small show. It's me and a bag of chips."],
    [
      ['Wave', 'She laughs. She keeps watching you'],
      ['Rip the cameras out', "She can't touch your power. She sulks"],
      ['Talk to the camera', 'Say the vault is empty. Will she buy it?'],
    ],
    {
      wave: '+“Ha. Other one. The lamp.” She hangs up happy.',
      rip: 'You pull out two cameras. Then a third one nobody mentioned.',
      lie: '+You tell Murray, loudly, that the vault is empty. Somewhere, Nikki writes that down.',
      fail: '“Cute,” says the lamp. “Your eyebrows go up when you lie.”',
    },
  ],
  flat2: [
    ["I came home and there was no home. I'm not mad. I'm taking notes. What do you eat for breakfast?", "You got the house, the shed and my good ladder. I'm sitting on the mailbox. So. What do you usually have for breakfast?"],
    [
      ['Eggs. Why?', "She's nicer when you play along"],
      ['Send her a tent', '{n}. Funny enough to cool her off'],
      ["I don't. I'm up at five", 'She comes early. At least you know'],
    ],
    {
      eggs: '+“Eggs. Great. No reason.” You hear a pen.',
      tent: '+She sends a picture. She put the tent up. In your driveway.',
      five: '-“Ooh. Then five it is.” Click.',
    },
  ],
  lost2: [
    ["You left a glove. Lefty, size large, smells like gravel. I'm keeping it. Want to know why you lost?", "Somebody ran out of here so fast they left a glove. I'm wearing it. It's still warm. Want to know what you did wrong?"],
    [
      ['Tell me', '{n}. She tells you where the traps are'],
      ['Keep it. I have the other', 'She likes that answer'],
      ["There's a camera in it", 'Bluff. Will she fall for it?'],
    ],
    {
      tell: '“Trucks first, brains last. That\'s your whole problem.” She also sends a little map. It has hearts on it.',
      keep: "+So now we each have one glove. That's basically a friendship.",
      bluff: "+Crunch. “There. Smashed it.” Then you hear shovels, moving things around. Now you know where things are.",
      fail: '“It had a mitten clip in it,” she says. “Your mom loves you.”',
    },
  ],
  won2: [
    ["Your guns were quiet for a while there, hey? Weird. You should get somebody to look at that. I know a girl.", 'I was in your house! Did you see me? No, because your guns were napping. I know a girl who fixes that.'],
    [
      ['What does she charge?', '{n}. Your guns stay on for {half}'],
      ["It wasn't you, was it?", 'See who she points at'],
      ["Your van's on camera", 'Bluff. Might get {n} back'],
    ],
    {
      hire: "+A girl in a van shows up. It's Nikki in a hat. She does fix it, though.",
      blame: "“Me? No. {y} was asking what your breaker box looks like.” She's enjoying this far too much.",
      bluff: '“Which camera.” Silence. “Fine.” The money\'s in your mailbox. It\'s all quarters.',
      call: '“I don\'t have a van,” says Nikki, from a van.',
    },
  ],
  held2: [
    ["Ow. Who is on that machine gun? I want to steal them.", 'Your machine gun guy WAVED at me. While shooting. I need him. What does he cost?'],
    [
      ['Not for sale', 'Your guards heard that. They stand taller'],
      ["It's on a timer", 'She looks for it all night. Or she laughs'],
      ['Make me an offer', '{n} now. 1 gun is off next time'],
    ],
    {
      no: 'Ugh. Loyalty. In this economy.',
      timer: "+She spends all night looking for a timer. There's no timer. There are nine pictures of her looking.",
      swear: "Timers don't swear at me. That one knew my middle name.",
      sold: "+“Pleasure.” Your gunner has a new jacket. You both pretend he doesn't.",
    },
  ],
  rat2: [
    ["You broke it FIRST? I had Thursday circled! I had a whole thing planned for Thursday!", "You stabbed ME in the back? I was doing it THURSDAY! It's on my calendar! I drew a little knife beside it!"],
    [
      ['I saw your calendar', "She's impressed. She hates that"],
      ['What was the thing?', 'Hear the plan. See her traps'],
      ['Still free Thursday?', 'She comes sooner than Thursday'],
    ],
    {
      cal: "+You LOOKED in my CALENDAR? Okay, that's... no. I'm still mad. It was good, though.",
      thing: "“There was going to be a fog machine,” she says. She's truly upset. She sends you the drawing.",
      thu: '“Why wait,” says Nikki.',
    },
  ],
  sign2: [
    ["You spelled it right and everything! I'm keeping a picture. Now look out your window.", "I LOVE it. I had my picture taken with it. I got you something back. It's big. Look outside."],
    [
      ['Look out the window', 'She put one up too. She had fun'],
      ['Close the curtains', 'She hates being ignored'],
      ['Draw on hers', 'The town loves it. +1 favour'],
    ],
    {
      look: "+Across the road there's a new billboard. It has your grade nine school picture on it.",
      shut: '“I can see you closing the curtains,” says Nikki.',
      draw: "“It's a good moustache,” she says. “It suits me. I hate that.”",
    },
  ],
  side2: [
    ["You and {x}, hey? I'm not jealous. I'm just going to be on your roof for a bit.", "So you go out with {x} now? That's fine. I'm fine. I only moved your patio furniture a little bit."],
    [
      ['It was only business', 'She lets it go. Mostly'],
      ["I'd ride with you too", '{k} Nikki squads on your next {x} raid'],
      ['{x} pays better', 'She pays {n}, or she takes it badly'],
    ],
    {
      biz: '“Sure. Business.” Something walks across your roof.',
      ride: '+I call the front seat. I call it forever.',
      more: "“How much better?” She whistles. “Fine. Check your mailbox. Don't touch the wire.”",
      blow: "-“Aw. Then you won't miss your porch light.” It's gone. Not just off. Gone.",
    },
  ],
  feud2: [
    "Quick survey. {x} or me? There's no wrong answer. There's one wrong answer.",
    [
      ['You', 'Nikki is happy. {x} hears about it'],
      ['{x}', '{He} is happy. Nikki writes it down'],
      ['Whoever pays more', '{n} from both. Never let them compare'],
    ],
    {
      you: '+Correct! You win a friend. Batteries not included.',
      them: "-“Okay! Thanks for taking part.” She's still smiling. You can hear it. It's awful.",
      both: "Two deliveries before supper. One of them ticks. It's a clock. It's just a clock.",
    },
  ],
  doubt2: [
    ["I heard about you and {x}! Amazing. Horrible. So when you do it to me, could you text first?", "You hit {x} in the middle of a deal. That's MY thing. If I'm next, I want a text first. A nice one."],
    [
      ["We're good, you and me", '{n} says you mean it'],
      ['{x} had it coming', 'She laughs, or she changes the locks'],
      ["Sure, I'll text", "Honest. She'll be ready for you"],
    ],
    {
      good: "+Aw. I'm putting this in the drawer with the other promises. It's a small drawer.",
      nod: "+{x} SO had it coming. I was going to do it myself. I had a hat picked out.",
      move: "“Mm-hm,” says Nikki. You hear a lock. And another lock. That's a lot of locks.",
      pencil: "+See, now I like you again. That's annoying. Send a good text, okay? With effort.",
    },
  ],
  beg2: [
    "Okay, so I have {k} streets and a van. It's a nice van. Lend me {n} before I have to be honest with somebody.",
    [
      ['Here you go', 'You get {m} back. Maybe'],
      ['Sell me a street instead', '{n}. You get {st}'],
      ['Try being honest', "She'll remember you said that"],
    ],
    {
      lend: "+You're a good person. I'm writing it down so I can read it when I'm robbing you.",
      street: "“{st}. Fine. Take it. The third step creaks.” She stops. “That's where I used to sit.”",
      wash: '-“Honest,” says Nikki. “Okay. Honestly? I know where you sleep.”',
    },
  ],
  couch: [
    "Nice couch. You should close the blinds. Anyway I'm bored. Tell me something I don't know about {x}.",
    [
      ['{x} sleeps till ten', 'She pays {him} a visit. {He} may ask why'],
      ['Tell her about you', 'Something true. She keeps those'],
      ['Make something up', 'Funny if she buys it'],
    ],
    {
      ten: '+“Till TEN?” You hear a van door. “You\'re the best neighbour.”',
      snitch: "-“Till TEN?” She went right over and said hi. And then she said where she'd heard it.",
      you: "“Huh,” she says, after a while. “I was going to use that against you. I still might. But nicely.”",
      geese: "+“{x}'s scared of GEESE?” You've started something. There's a goose outside {his} place right now.",
      fail: '“I went to school with {x}\'s sister,” says Nikki. “Try again.”',
    },
  ],
  dare1: [
    "Bet you can't win a raid with no help. No air strike, no first aid, no horn. Just you. {n} says you can't.",
    [
      ["You're on", 'Win one with no powers for {n}'],
      ['Make it {m}', "She might. She's that bored"],
      ["I don't take dares", 'Nikki stays bored. That is worse'],
    ],
    {
      on: "+Yes! Okay. I'm getting a chair. I'm getting the good chair.",
      more: "+Ooh. Look at you. Done. I'm telling EVERYBODY.",
      same: '{n}. And stop batting your eyes. I can hear it.',
      no: 'Boo. Fine. I\'ll find something else to do. Say hi to your breaker box.',
    },
  ],
  dare2: [
    "Okay. I watched from the water tower. That was actually good. Don't tell anyone I said actually.",
    [
      ['You said actually', "She's warming up to you"],
      ['Double it. Same again', 'Win one more like that for {n}'],
      ['You were on the TOWER?', 'She shows you what she saw up there'],
    ],
    {
      act: '+“I did NOT.” She did. You both know it. It\'s nice.',
      again: "+Again? AGAIN again? I'm bringing binoculars. I'm bringing soup.",
      tower: "+“You can see everything from up there.” She sends you {x}'s yard, traps and all. Somebody's in a hot tub.",
    },
  ],
  lights: [
    "In ten minutes {x}'s whole street goes dark. I'm bored, not paid. You want to be standing there or not?",
    [
      ["I'll be standing there", 'Next {x} street you hit starts dark'],
      ['Warn {x}', '{He} owes you. Nikki might find out'],
      ['Do my street too', "Everybody's fooled. You sit in the dark"],
    ],
    {
      stand: '+Bring a flashlight. Bring two. I lost mine in your ceiling.',
      warn: '{x} sat up all night beside the breaker box with a bat. Nikki saw the bat. She\'s wondering who talks.',
      caught: "-{x} had a bat and a lawn chair and your name on a napkin. I liked you. I did.",
      mine: "+You want me to rob YOU so you look innocent? I've never respected anybody more.",
    },
  ],
  driver: [
    "One of my drivers wants to work for you. He's good. He is also crying. Take him?",
    [
      ['Send him over', '1 extra squad, 2 raids. Could be a spy'],
      ['Take him, watch him', '{n}. Spy or not, you will know'],
      ['No thanks', 'Nothing changes. He cries louder'],
    ],
    {
      take: "He shows up with a duffel bag and a box of tissues. He drives like an angel. An angel with no licence.",
      watch: "+Jas rode with him for an hour. “He's fine,” says Jas. “He just really loved that van. Over.”",
      spy: "+Jas rode with him for an hour. He had Nikki in his phone as “Mom”. Now he only texts her what you tell him to.",
      no: "“Okay,” says Nikki. “He's in your driveway, though. I already dropped him off.”",
    },
  ],
  driver2: [
    "That new driver of ours. He texts every time we load up. He's got Nikki in his phone as “Mom”. Over.",
    [
      ['Fire him', 'Nikki stops hearing your plans'],
      ['Let him text. Lies', 'Nikki guards the wrong streets'],
      ['Ask him about it', 'He switches sides, or he runs'],
    ],
    {
      fire: "He took the duffel bag. He left the tissues. They're good tissues.",
      lies: "+You tell him you're hitting the car wash at nine. At nine there are forty people guarding a car wash.",
      stays: '+He cried for an hour. Then he told you everything. Then he cried again. He\'s yours.',
      runs: 'He said he had to get something from the truck. Then he took the truck.',
    },
  ],
  heist: [
    "Armoured truck. Highway 16. Two guys, one's asleep. {n}, split down the middle. I need somebody who doesn't talk.",
    [
      ["I'm in", 'Your half is {m}, if it goes right'],
      ["I'm in. I hold the bag", 'Keep all of it and run. She comes after'],
      ['Tip off the truck', "{m} reward. She'll wonder who talked"],
    ],
    {
      win: "+The one who was asleep stayed asleep. Your half's in a hockey bag on your step. It still smells like hockey.",
      lose: "Turns out the sleeping one was the good one. You got out with a flat tire and a fine for {w}.",
      short: '“Funny story,” says Nikki. “There was less in there than I thought.” Your half is smaller than her half.',
      run: "-You drove off with the bag. In the mirror she got smaller and smaller, and she didn't wave.",
      tip: 'They sent a nice letter and a gift basket. Nikki saw the basket. She\'s thinking about the basket.',
    },
  ],
  secret2: [
    "{w} I've got a picture. I could put it on a billboard. Or {n}. Or you could make me laugh.",
    [
      ['Pay her', '{n}. It stays quiet'],
      ['Put it up, then', 'The town finds out. You save {n}'],
      ['Make her laugh', 'She has high standards'],
    ],
    {
      pay: '+Deleted! Well. Moved.',
      up: '“Bold,” says Nikki. The ladder\'s already on the van.',
      laugh: "+She drops the phone. She's gone for a whole minute. “Okay. Okay. It's gone. Do the voice again.”",
      flat: "Silence. “I've had funnier parking tickets,” she says. Up it goes.",
    },
  ],
  rich2: [
    "I can hear your vault from here. It's humming. Do you know how hard it is to be good right now?",
    [
      ['Here. For being good', '{n}. She stays good for a while'],
      ['Come and try', 'She loves a dare. She might'],
      ["That's the freezer", "She checks. Now you know she's been in"],
    ],
    {
      pay: "+You bribed me! That's the nicest thing anybody's done to me on purpose.",
      come: "-“You can't say that to me and then go to BED,” says Nikki.",
      meh: "+“Nah,” she says. “It's no fun when you're awake.” She sounds kind of touched.",
      freezer: "“It's not the freezer,” she says. “I unplugged the freezer.” You change every lock in the house.",
    },
  ],
  mole1: [
    "One of your three is selling me your plans. I won't say who. I'll say this: {w}",
    [
      ['Give me another clue', '{n}. She loves this game'],
      ['Set a trap', 'Tell each of them a different story'],
      ["You're lying", 'Nothing changes. Maybe she is'],
    ],
    {
      clue: '+“Okay, one more.” She\'s having the best day. “{w}”',
      trap: 'You tell Tanya the rink, Murray the gate and Jas the gravel pit. Now you wait and see where the trucks go.',
      liar: '“I lie all the time,” says Nikki. “That\'s what makes it fun when I don\'t.”',
    },
  ],
  dog2: [
    "Okay so I may have a dog in my van. He got in by himself. He likes my chips. What do I do.",
    [
      ['Drop him at my place', "You take him home. Dozer's a mess"],
      ['Sell him back', '{n} for you. If Dozer never finds out'],
      ["Keep him. I'm quiet", 'Nikki owes you. So does the dog'],
    ],
    {
      home: '+Bucket jumps out, eats your mitt and falls asleep on Dozer\'s boots. Dozer can\'t talk. He just holds your sleeve.',
      sell: "Dozer pays. He counts the money, then he counts the dog's ears. One. It's him.",
      keep: '+“He\'s called Kevin now,” says Nikki. “He has a scarf.”',
    },
  ],
  poker3: [
    "Fun fact. I bought your poker debt off Dozer for a case of pop. You owe ME now. {n}.",
    [
      ['Pay her', '{n}. She is almost sad about it'],
      ['Pay in gossip', 'Tell her about {x}. {He} may hear'],
      ['I owe nobody', 'She collects it in the dark'],
    ],
    {
      pay: '+Ugh. I wanted you to say no.',
      gossip: '+“{x} has a storage locker?” You hear chips. “Paid in full.”',
      none: '“Okay!” says Nikki, very happy. “Goodnight, porch light.”',
    },
  ],
  cut2: [
    ["Funny story about our truce. It was a Monday truce. Also, I'm in your basement.", "Hi! So, the truce is over. I'd have told you sooner, but I was under your stairs and there's no signal."],
    [
      ["Breaker's on a padlock", 'Works if you got ready. Else a bluff'],
      ['Take something and go', '{n} gone. No fight'],
      ['Lights on. Come out', 'She has friends on your lawn. Fight'],
    ],
    {
      lock: "+You put a PADLOCK on it? You hear her kick something. “Who TOLD you?”",
      nolock: "“This little thing?” says Nikki. Click. It's very dark in here. Trucks are coming.",
      take: 'She takes {n} and your good stapler. She leaves a note. It says “hi”.',
      fight: '-The lights come on. There are nine of them on your lawn. One of them waves.',
    },
  ],
  job2: [
    ["Want to do something mean for money? {w} And it wasn't my idea.", 'You, me, a bad idea. {w} If anybody asks, we were bowling.'],
    [
      ["I'll do it", '{n} and {k}. You have {for}'],
      ['What did {x} do to you?', 'She tells you. It is a good story'],
      ['Not today', 'She finds somebody fun'],
    ],
    {
      yes: '+Eee! Okay. Be cool. Be cool. Text me EVERYTHING.',
      why: "“{x} said I peaked in high school.” Long silence. “I was GREAT in high school.” The note's in your jobs.",
      no: "Ugh. You used to be fun. Last week you were fun.",
    },
  ],
  friend2: [
    "{x} paid me to turn your lights off. I'm telling you because I like you. I'm keeping the money, though.",
    [
      ['Split it with me', '{n} for you'],
      ['Turn theirs off instead', 'Next {x} street you hit starts dark'],
      ['Thank you, Nikki', "Nobody ever says that to her"],
    ],
    {
      split: '+Fine. Half. You drive a hard bargain for somebody I was about to rob.',
      theirs: "+Take {x}'s money to rob {him}? I love this. I'm going to do it in {his} own hat.",
      thanks: '“Oh,” says Nikki. “You\'re welcome?” She tries it again. “You\'re welcome.” She\'s going to be weird all day.',
    },
  ],
  fear2: [
    "Everybody says you're the one to worry about now. So, hi! I'm sending {n}. Please go look at somebody else.",
    [
      ['Look at somebody else', '{n}. You leave her alone for {half}'],
      ['Double it', 'She might. You are that scary now'],
      ['Keep your money', "She doesn't know what to do with that"],
    ],
    {
      ok: '+Thank you! Great. Have you seen Duke? Duke looks great right now.',
      dbl: "“DOUBLE?” She's gone for a second. “Fine. I hope you step on a plug.”",
      no2: "“No,” she says. “That was all my scared money.” She sends the first number. She moves twice that night.",
      free: "+“What's the catch. There's a catch. Tell me the catch.” There's no catch. She's going to be up all night.",
    },
  ],
  hate2: [
    [
      "I made a list of people I can't stand. It's just you. I had it laminated.",
      "I finished my enemies list! It's one name. It looked empty, so I wrote you down twice. Then I laminated it.",
    ],
    [
      ["Who's next on the list?", 'She starts something with {x}'],
      ['Can I get off the list?', '{n}. She lets most of it go'],
      ['Put it on a billboard', 'She will. The town laughs. +1 favour'],
    ],
    {
      second: '+“Ooh. Good question. {x}, probably.” You hear a marker. “Okay. Now I have to laminate it AGAIN.”',
      off: "+“Fine.” You hear scissors. “Now it's a list with nobody on it. That's so sad. Look what you did.”",
      sign: "“It's been up since noon,” says Nikki. “I wanted to see if you'd say it.”",
    },
  ],
  miss2: [
    "You don't pick up. I had a really good offer. Now I have an okay offer.",
    [
      ["What's the okay offer?", '{n} for listening to her'],
      ['I was asleep', "She knows. She was there"],
      ['Send it in the mail', "She's hurt. She won't say so"],
    ],
    {
      offer: '+Here\'s {n}. The good one was double and a horse. You missed a HORSE.',
      sleep: '+“I know,” says Nikki. “You talk about gravel.” Long pause. “It was kind of sweet.”',
      mail: "“I have your mail,” she says.",
    },
  ],

  // ----- Duke -----
  peace3: [
    [
      "All this shooting is hard on property values. {for} of quiet. I've written it down, you only have to nod.",
      "I propose we stop, for {for}. I've done the numbers. We're both losing windows and I sell windows.",
      "I have a gap in my calendar for not fighting you. It's {for} long. You'd only have to nod.",
    ],
    [
      ['Nod', 'Truce with Duke for {for}'],
      ['What is my nod worth?', 'Might get you {n} on top'],
      ['No deal', 'No truce. He keeps the paper'],
    ],
    {
      yes: "+Wonderful. I've filed it under T. For trust. I find that funny.",
      paid: 'An advance on good manners. Very well. Count it, I would.',
      nopay: "I see. You'd like to be paid to be polite. No, I don't think so.",
      nah: "As you like. I'll keep the paper. You'll want it later, and it will cost more.",
    },
  ],
  gang3: [
    ["{x} and I disagree about a parking lot. I can lend you {k} squads for one visit to any street {he} owns. You'd do the visiting.", "{x} has sent ME a bill. I'd like somebody to visit one of {his} streets. I'd lend them {k} squads, and I'd hold their coat."],
    [
      ["I'm in", '{k} Duke squads on your next {x} raid'],
      ['And my expenses?', 'Might get you {n} on top'],
      ['Warn {x}', '{He} owes you. Duke might hear'],
    ],
    {
      in: '+Splendid. My men are sober, paid and home by eleven.',
      paid: 'Expenses. Of course. He counts it out loud, so the room can hear what you cost.',
      nopay: "I'm offering you men. You're asking me to tip you.",
      warn: "{x} moved everything worth taking. Duke isn't upset. He's writing down who knew.",
      caught: "-Two people knew about the parking lot. I'm one of them.",
    },
  ],
  took3: [
    ["I see {st} has changed hands. No hard feelings. I do own the snow plow contract there, and the contract is {n}.", 'Congratulations on {st}. The street is yours. The snow on it is mine. I can have it removed for {n}.', "I see you've moved into {st}. I still hold the plow contract. It's {n}, and they're calling for thirty centimetres."],
    [
      ['Pay for the plow', '{n}. Duke stays polite'],
      ["We'll shovel", 'Free. He writes it down'],
      ["The plow's mine too now", 'Sell it for {m}. He wants it back'],
    ],
    {
      pay: '+A pleasure. By noon {st} is the cleanest street in town.',
      shovel: 'It snows that night. It only seems to snow on {st}.',
      plow: "-Then you'll want to know about the brakes. Good day.",
    },
  ],
  flat3: [
    ["I have had the damage added up. {n}. I don't expect you to pay it. I expect you to remember the number.", "I had three men count what's left. It took them no time at all. The damage is {n}. I've had the bill printed on nice paper."],
    [
      ['Pay half of it', '{m}. He stays a gentleman'],
      ['Frame it', 'It hangs in your hall. +1 favour'],
      ['Send the bill to {x}', 'They fall out, or he checks the writing'],
    ],
    {
      half: '+Half. And the same day. I had you down as a different sort of person.',
      frame: "I hear it's a nice frame. I sell those too.",
      bill: '+{x} sent it back with a boot print on it. Duke has had the boot print added up as well.',
      lean: "-I compared the handwriting. Yours leans.",
    },
  ],
  lost3: [
    ["Your people left through my front gate in a hurry. I've put their things in a box. The storage fee is {n}.", "You left some things in my yard. Two boots, a thermos, most of a plan. I've put them in a box. The box is {n}."],
    [
      ['Pay the fee', '{n}. 1 extra squad next raid'],
      ['Keep the box', 'Free. He reads what is in it'],
      ["I'll come get it myself", "{m} if you win there. He'll be ready"],
    ],
    {
      pay: "+Everything's folded. There's a mint on top.",
      keep: "Very well. A thermos, a scarf and a map of my own yard. I'll hang on to the map.",
      self: "Do come. I'll leave the box where you can see it, and four men where you can't.",
    },
  ],
  won3: [
    ["I've taken only what I could carry. I left a receipt on your counter. You'll notice I rounded down.", "Thank you for having me. There's a receipt on your counter. I also turned your heat down. You were wasting money."],
    [
      ['I want it back. With tax', 'He respects paper. Slightly'],
      ['Frame the receipt', 'He is flattered. He eases off'],
      ['Where did you get in?', '{n}. He sells you your own weak spot'],
    ],
    {
      tax: "+With tax. Which province? He sends it. He used the cheaper one.",
      notax: "Section four, no returns. There is, in fact, a section four.",
      frame: "You're taking this very well. It makes me want to go slower next time.",
      weak: "+North side, behind the store. I'd put a man there. I'd put mine there, but you'd object.",
    },
  ],
  held3: [
    ["That did not go as planned. I'd like to pretend it didn't happen. What would pretending cost?", "I've had a poor evening at your gate. I'd prefer that it hadn't happened. I find most things can be unhappened, for a price."],
    [
      ['{n}', 'He pays. The town never hears'],
      ['I want a billboard of it', "The town laughs. Duke won't"],
      ['Nothing. I saw nothing', 'He owes you. He hates that'],
    ],
    {
      pay: "It's in your mailbox before you hang up. There's a thank-you card. It's blank.",
      sign: "-“I own the billboards,” says Duke. He doesn't own the one by the car wash.",
      free: '+“I won\'t forget it,” he says. He sounds sorry about that.',
    },
  ],
  rat3: [
    ["I've been reading our agreement again. The part where you promise. It's a short part.", 'I had a nice frame for our agreement. Now I have a nice frame. Tell me, what do you think a promise is for?'],
    [
      ['What does a new one cost?', '{n}. He calms down a bit'],
      ['I only read the front', 'He almost laughs'],
      ["Want {x}'s secrets?", 'Duke is pleased. {x} might find out'],
    ],
    {
      cost: 'A broken promise is like a used truck. You pay a little more each time it changes hands.',
      front: "One dry laugh. “That was my joke. I was saving it.”",
      sell: "You'd sell me {x}'s secrets. While they're warm. I'm almost proud of you.",
    },
  ],
  sign3: [
    ["Clever. I bought the board your sign is on. As of noon, you're paying me rent. {n}.", "I've read your sign. The spelling's fine. The land under it is mine, though, since about ten this morning. Rent is {n}."],
    [
      ['Pay the rent', '{n}. The sign stays up'],
      ['Take it down', 'Duke wins this one'],
      ['Put up a second one', 'Across from his kitchen. +1 favour'],
    ],
    {
      pay: "+Prompt. I'll leave the light on for it.",
      down: 'By one o\'clock it says FOR RENT. By two it says RENTED.',
      more: "-He's ordered blinds. He owns the blind store. He's still furious.",
    },
  ],
  side3: [
    ["I understand you're working with {x}. I'd only mention that I pay on time.", "You were seen with {x}. Three people told me before lunch. I'd only mention that my lunches are better."],
    [
      ['It was only business', 'He understands business'],
      ["I'd work with you too", '{k} Duke squads on your next {x} raid'],
      ['{x} pays better', 'He pays {n}, or he takes offence'],
    ],
    {
      biz: "It always is. That's what I like about it.",
      ride: "+Then we understand each other. I'll lend you three squads. They've eaten.",
      more: 'I see. Then let me round that up. He rounds it up.',
      blow: "-I'd rather not bid against {x}. It lowers us all.",
    },
  ],
  feud3: [
    "{x} and I are about to disagree, loudly. I'd like to know which side of the road you'll be on.",
    [
      ['Yours', 'Duke is happy. {x} hears about it'],
      ["{x}'s", '{He} is happy. Duke makes a note'],
      ['Whoever pays more', '{n} from both. Never let them compare'],
    ],
    {
      you: "+Very wise. I'll have somebody send you an umbrella. You'll know why.",
      them: '-I appreciate a clear answer. I\'ll be charging you for it.',
      both: 'Two envelopes by supper. One has a wax stamp on it. Burn that one first.',
    },
  ],
  doubt3: [
    ["I read about you and {x}. I've moved our agreement to a different drawer. The one with a lock.", "{x} called me about you, at some length. I've put our agreement in a drawer with a lock, and I've moved the drawer."],
    [
      ["We're good, you and me", '{n} says you mean it'],
      ['{x} had it coming', 'He agrees, or he counts his doors'],
      ['Keep it locked', "Honest. He'll be ready for you"],
    ],
    {
      good: "+A deposit. On your word. Do you know, that's exactly what I'd have asked for.",
      nod: 'Between us, yes. I had {x} down for a bad end by March.',
      move: '-“I\'m sure,” says Duke. He\'s put two men on his porch. They\'re very polite too.',
      pencil: 'Candid. I\'ll return the favour: there are now two locks.',
    },
  ],
  beg3: [
    "I find myself short. It's a new feeling and I don't care for it. {n}, and I'll owe you. In writing.",
    [
      ['Here you go', "You get {m} back. It's in writing"],
      ['Sell me a street instead', '{n}. You get {st}'],
      ['No. I like this', 'He remembers. Duke always does'],
    ],
    {
      lend: "+Thank you. I've written it on my best paper. I'm down to three sheets.",
      street: 'He reads the deed out loud, all of it. Then he takes off his hat. “{st},” he says. “Look after the gutters.”',
      wash: "-I'm sure you do. Enjoy it. I've put a date on it.",
    },
  ],
  loan1: [
    "You look like somebody with plans and no money. I can lend you {n}. You bring back {m} in {for}. I'll even use a pen.",
    [
      ['Take the loan', '{n} now, {m} back in {for}'],
      ["I'll read the back first", 'A better deal, or no deal'],
      ['No thanks', 'Nothing changes. He keeps the pen'],
    ],
    {
      yes: "Sign here, here, and where it's blank. It won't be blank later.",
      better: "+You read the back. Nobody reads the back. I'm moved. Let me tear a piece off.",
      nodeal: "It's a good back. I worked hard on that back. He takes the pen away.",
      no: "Of course. The offer stands. The number doesn't.",
    },
  ],
  loan2: [
    "Friendly reminder. {m}, and you have {half}. I only send one friendly one.",
    [
      ['Pay it now', '{m}. You and Duke are even'],
      ['Half now, half later', 'He might take it'],
      ['What loan?', 'You save {m}. He sends people'],
    ],
    {
      pay: "+To the dollar. You've no idea how rare that is. I'm a little sad.",
      half: 'Half is a beautiful start. He writes the other half down twice.',
      nohalf: "I don't do halves. Ask the man who owned half this street.",
      what: "-That's the third time I've heard that. The other two are very quiet now.",
    },
  ],
  loan3: [
    "You're late. I took the liberty of sending a truck. And a man. And another man.",
    [
      ['Pay them at the door', '{n}. That is {m} and their lunch'],
      ["Tell them it's next door", 'They might be new'],
      ['Let them try', 'They are on their way'],
    ],
    {
      pay: 'The bigger one counts it. The other one asks to use your bathroom. They say you have a lovely home.',
      next: "+They've been knocking on an empty house for an hour. Duke's given up for today. He's added the hour to your bill.",
      new: '-“They\'re not new,” says Duke. “That\'s my brother-in-law. He\'s been in your kitchen.”',
      fight: "-How brave. I've told them to use the side door. They'll use the wall.",
    },
  ],
  buyst: [
    "I'd like {st}. {n}, tonight, and we both act surprised tomorrow.",
    [
      ['Sold', '{n}. {st} is his'],
      ['Double it', 'He likes to haggle. A bit'],
      ['Sold. Keep a key', '{n}, and an easy way back in'],
    ],
    {
      sold: "+You've been very sensible. The sign's up before the ink is dry.",
      dbl: '+You haggle like my mother. She was feared. He pays it.',
      no2: "No. But thank you for the exercise.",
      key: '+A pleasure. He changes the front lock. You kept the back one.',
    },
  ],
  sellst: [
    "I can sell you {st} for {n}. Technically it's {x}'s. That part is between you and {him}.",
    [
      ['Buy it', "It's yours. {x} won't like it"],
      ['Only with real papers', '{m}. {x} signs. No trouble'],
      ['Tell {x}', '{He} owes you. Duke does not'],
    ],
    {
      buy: "Congratulations. I'd change the locks. I'd change them today.",
      papers: "You're no fun. He sighs, and opens the other drawer.",
      tell: "{x} went to see Duke about it, with a bat. “A misunderstanding,” Duke tells everybody, through a door.",
    },
  ],
  wed1: [
    "My daughter is getting married at the Ex grounds. Everyone's coming. I trust you'll bring a gift and leave the trucks at home.",
    [
      ['Bring a nice gift', '{n}. Duke remembers his guests'],
      ['Bring a toaster', 'Cheap. Charlene has five already'],
      ['Bring the trucks', "His guards are at the bar. He won't forgive it"],
    ],
    {
      gift: '+You\'re at table four. That\'s the good side. Charlene cries. Duke cries, then bills you for the chair cover.',
      toast: "“Another one,” says Duke, very quietly. They'll be eating toast till they die.",
      trucks: "Wonderful. There's plenty of parking. He has no idea. Or he does.",
    },
  ],
  wed2: [
    "I'm doing the food for Duke's wedding. His guards are all at my table asking about perogies. Somebody could walk right into his place.",
    [
      ['Walk right in', 'Next Duke street: hardly any guards'],
      ['Let them have their day', 'Duke hears you stayed away'],
      ['Tell {x} about it', '{He} crashes it. Nobody sees you'],
    ],
    {
      walk: "“I'll tell them there's a second batch,” says Tanya. “There's no second batch. Go.”",
      stay: '+Good. She\'s a nice girl. She asked for extra onions at her own wedding. I respect that.',
      tell: "{x} came through the tent at cake time. There's a video. There's cake on the video.",
    },
  ],
  wed3: [
    "Charlene says thank you for the gift. She's returning it. But she says thank you.",
    [
      ['Happy for them both', 'Truce with Duke for {for}'],
      ['Any cake left?', 'He laughs. +1 favour'],
    ],
    {
      happy: "+“I had a whole speech,” says Duke. “I only got to the second page.” He'd like some quiet now. {for} of it.",
      cake: "+He sends a piece. It's the corner piece. From Duke, that's practically a kiss on the forehead.",
    },
  ],
  wed4: [
    "You raided me during the father-daughter dance. I kept dancing. I want you to think about that.",
    [
      ["I'm sorry", '{n}. It is a start'],
      ['What was the song?', "He's coming. In the good suit"],
      ["It was {x}'s idea", 'Long shot. He might believe it'],
    ],
    {
      sorry: 'Charlene gets a cheque and a card. The card has a duck on it. It was all they had at the gas station.',
      song: '-He tells you the song. He tells you how long it is. He says that\'s how long you have.',
      idea: "“Then I'll dance with {x} next,” says Duke.",
      noidea: '-{x} was at table six, crying. Try again.',
    },
  ],
  print: [
    ["About our truce. You'll find on the back that it doesn't cover weekends.", "I've found something in our agreement. Page three. “Not valid on weekends.” I was as surprised as you are."],
    [
      ['What does a weekend cost?', '{n}. The truce goes on'],
      ["It's Tuesday", "He's coming anyway"],
      ['Read your copy again', 'He folds if you were ready for him'],
    ],
    {
      pay: "There. You've bought yourself a Saturday. They're lovely this time of year.",
      tue: '-“Is it,” says Duke. “It says here it isn\'t.”',
      page: '+Pages turn. One of them turns back. “You wrote on MINE,” says Duke. The truce stands.',
      nopage: '-Nice try. I make the paper.',
    },
  ],
  auction: [
    ["Farm auction on Saturday. There's a grain truck and, under a tarp, something that used to be army. Bid with me or against me?", "There's an auction out by the correction line. I've got my eye on a truck with no plates and a past. Are you bidding with me or against me?"],
    [
      ['With you', '{n}. You share it. 1 extra squad, 2 raids'],
      ['Against you', '{m} if you win it. 3 extra squads'],
      ['Run up the price', 'He goes broke on it. Or he sees you'],
    ],
    {
      with: '+You get the back half. Duke gets the front half. There\'s a schedule on the fridge.',
      won: "+SOLD, to the one scratching their nose! It's green, it's loud and it starts on the third try.",
      lost: 'Duke bids by raising one eyebrow. You never had a chance.',
      up: '+Duke paid four times too much for a tarp. There was nothing under it but another tarp.',
      seen: '-“You were bidding from behind a horse,” says Duke. “I could see your feet.”',
    },
  ],
  judas3: [
    "You have a truce with our friend {x}. {n} if you forget about it the next time you're in the neighbourhood.",
    [
      ['I forget things', "{n} when you hit {x}. You'll be a rat"],
      ['I keep my word', '{x} hears you said no'],
      ['Tell {x} the price', '{He} might pay you too'],
    ],
    {
      yes: "+I thought you might. I've already forgotten this call. That's how it's done.",
      no: 'How old-fashioned. I had a grandfather like you. He had one pair of shoes.',
      match: '+{x} matched it. Not a word, just an envelope. You\'re getting paid to do nothing. You\'re basically Duke.',
      nomatch: '“So that\'s what I\'m worth,” says {x}. {He} thinks about it. {He} thinks it should be more.',
    },
  ],
  rich3: [
    "I had your vault appraised. From across the street, with binoculars. {n}. You should keep it somewhere safer. I rent safes.",
    [
      ['Rent a safe', '{m}. He keeps people off for {half}'],
      ['Sell me the binoculars', '{m}. See the traps on his next street'],
      ['Move the vault tonight', 'Free. Everybody has to start over'],
    ],
    {
      safe: "+A wise choice. It comes with two men. They don't talk. One of them hums.",
      bino: "Hm. Very well. They only really point at my house now.",
      move: "+Murray moved the vault. Then Murray lay down in the snow. “Yep,” he said. He didn't get up for a while.",
    },
  ],
  cut3: [
    ["I've had a better offer for our deal. I'd like you to know it was only slightly better. That's what hurts.", "Somebody's offered me money to stop being your friend. I said I'd need an hour to think. It's been fifty-eight minutes."],
    [
      ["I'll beat it", '{n}. The deal stands'],
      ["Who's buying?", "He tells you. They're still coming"],
      ["Then we're done", 'No deal. Hit him all you like'],
    ],
    {
      beat: '+There. That wasn\'t so hard. I\'ll tell {x} you were quicker. Not richer. Quicker.',
      who: "-{x}. I sold {him} your gate code and one hour. I kept the hour short. You're welcome.",
      done: '“Done,” says Duke. He tears the paper in half, and then, because he\'s Duke, he files both halves.',
    },
  ],
  job3: [
    ["I need something done by someone who isn't me. {w} I pay for that sort of thing.", "A small errand, for somebody discreet. {w} I'd send my own men, but they chat."],
    [
      ["I'll do it", '{n} and {k}. You have {for}'],
      ['What did {x} do to you?', 'He tells you, with dates'],
      ['Not interested', 'He has a list. You go lower on it'],
    ],
    {
      yes: '+Splendid. We never spoke. If we meet, I\'m a man asking you for directions.',
      why: "“In 2009,” says Duke. He keeps going. He has photos. He has a CHART. The note's in your jobs.",
      no: 'A pity. He crosses something out. He does it slowly, so you can hear the pen.',
    },
  ],
  friend3: [
    "{x} came to me to buy the plans to your house. I sold {him} somebody else's. I thought you should know what I spared you. {n}.",
    [
      ['Pay him back', '{n}. He likes a fair friend'],
      ['Whose plans were they?', '{x} turns up at the wrong place'],
      ['You could have said no', 'He could have. He thinks about it'],
    ],
    {
      pay: '+You see? This is why I like you. We both know what a thing costs.',
      whose: "+“The curling club's,” says Duke. {x}'s guys are going to break into a curling club.",
      no: "“Said no,” says Duke. “To money.” He's quiet for a while. “You're a strange influence.”",
    },
  ],
  hate3: [
    [
      "There's a bus out of Lloyd at six. I've bought you a seat. A window seat, and a sandwich. I consider that generous.",
      "I've worked out what it costs to move you to another town. One bus ticket, one sandwich. I've paid for both. It leaves at six.",
    ],
    [
      ['What kind of sandwich?', "He isn't used to being asked"],
      ['Sell the ticket', '{n} now. He finds out by supper'],
      ['How much for you to go?', '{m}. He stays away for {half}'],
    ],
    {
      what: "+“Egg salad,” says Duke. It's quiet for a while. “It's a very good sandwich.” Now you're both thinking about it.",
      sell: '-“Short Larry is on that bus,” says Duke. “With my sandwich.”',
      go: "“For ME to go?” He's never been asked. He names a price, and he goes. He sends a postcard. It's a bill.",
    },
  ],
  miss3: [
    "I don't leave messages. I leave prices. They go up each time.",
    [
      ['What was it about?', '{n} back of what you missed'],
      ['I was counting my money', 'He respects that completely'],
      ['Then stop calling', 'He stops being polite'],
    ],
    {
      what: "+A small thing. It's smaller now. Here's what's left of it.",
      count: '+“Say no more,” says Duke. He means it. He puts the phone down very gently.',
      stop: '-As you wish. I\'ll send people instead.',
    },
  ],

  // ----- your squad -----
  tanya_tip: [
    ["{x}'s whole crew was at the rink. They ordered for twelve but only nine sat down. The other three were looking at a map of your street.", "{x}'s crew paid off their tab today. The WHOLE tab. Guys only do that before a big night. And they kept looking at your chair."],
    [
      ['Ask {x} straight out', 'Listen to how {he} says it'],
      ['Get ready for them', '{n}. Guards up, guns on a backup line'],
      ['Feed {x} a lie', 'Might send {him} to the wrong place'],
    ],
    {},
  ],
  murray_tip: [
    ["Yep. So. {x}'s guys bought every extension cord in town. You don't buy forty extension cords for a truce.", "Yep. {x} asked me to weld a ram on a truck. I said what's it for. {He} said “a gate”. You've got a gate."],
    [
      ['Ask {x} straight out', 'Listen to how {he} says it'],
      ['Get ready for them', '{n}. Guards up, guns on a backup line'],
      ['Feed {x} a lie', 'Might send {him} to the wrong place'],
    ],
    {},
  ],
  jas_tip: [
    ["I count nine trucks with {x}'s sticker heading for your end of town. Unless they all need the same car wash. Over.", "Passed {x}'s yard. Every truck's parked pointing out. You park pointing out when you're leaving in a hurry. Over."],
    [
      ['Ask {x} straight out', 'Listen to how {he} says it'],
      ['Get ready for them', '{n}. Guards up, guns on a backup line'],
      ['Feed {x} a lie', 'Might send {him} to the wrong place'],
    ],
    {},
  ],
  tanya_rink: [
    "Ice machine's dead. I've got forty kids skating in ruts and a tournament at six. I need {n} or I need a miracle.",
    [
      ['Buy the part', '{n}. The whole rink likes you. +1 favour'],
      ['Ask Dozer to fix it', 'Free. Dozer loves the kids'],
      ['Try a garden hose', 'Free. It might even work'],
    ],
    {
      buy: '+It\'s running by five. The kids bang their sticks on the boards for you. You\'ve got something in your eye.',
      dozer: "+He fixed it with a hammer and a bad word. Then he drove it around for an hour. Nobody had the heart to stop him.",
      hose: "+Smooth as glass. Tanya says you're hired. You say you're not looking.",
      bump: "There's a bump at centre ice now. They're calling it a feature. Tanya's calling it something else.",
    },
  ],
  tanya_push: [
    ["{x}'s guys are on {st}. That's my street. You coming, or do I throw the fryer at them?", "There's a bunch of {x}'s guys on {st} and they're not ordering. They're measuring. Are you coming, or is it me and the fryer?"],
    [
      ["I'm on my way", 'Throw them off {st}'],
      ['Send some guys', '{n}. They clear the street'],
      ['Throw the fryer', 'It might work. It is a big fryer'],
    ],
    {
      go: "Good. I'll keep the coffee on. And the fryer.",
      guys: '+Eight guys and a snow blower. They left. I think it was the snow blower.',
      fry: "+It worked. Nobody's ever eating there again, but it worked.",
      miss: "I missed. Now they're on my street AND they smell like fries.",
    },
  ],
  tanya_tab: [
    "Murray owes my canteen {n} in chili dogs. He says put it on your tab. You have a tab?",
    [
      ['Pay it', '{n}. They both like you more'],
      ['Murray pays his own', "Tanya's fine with it. Murray's hurt"],
      ['Make it a contest', 'He eats it off the tab. Or he tries'],
    ],
    {
      pay: '+“Forty-one,” says Tanya. “He had forty-one. I thought you should know who you work with.”',
      own: "He's paying in welding. I've got the strongest napkin holder in two provinces.",
      win: "+Forty-two. In nine minutes. Nobody's proud. Everybody's proud.",
      lose: "Murray's lying in the penalty box. He says go on without him.",
    },
  ],
  murray_weld: [
    "I can weld your gate tonight. Or I can go home. It's minus 40 and my knees are making the decision.",
    [
      ['Weld it', "Your guards get a head start. His knees don't"],
      ['Go home, Murray', "He won't forget it"],
      ["Weld {x}'s gate shut", '{His} guards are stuck. If nobody sees'],
    ],
    {
      weld: "It's a good gate. It'd stop a train. He's lying on the floor of his truck now with the heat on.",
      home: "+“Yep,” says Murray. That's the most he's ever said about it.",
      shut: "+“Yep,” says Murray. At {x}'s place eleven guys are pushing on a gate that isn't a gate anymore.",
      seen: '“They saw me,” says Murray. “I waved. I had the torch in my hand, so it was a big wave.”',
    },
  ],
  murray_hands: [
    ["Forty guys got sent home from the upgrader. Big guys. Bored guys. They'd work for {n} and a hot lunch.", "Upgrader cut a shift. Forty guys in the lot, nothing to do. One's juggling wrenches. They'd work for {n} and a hot lunch. Yep."],
    [
      ['Hire them', '{n}. 2 extra squads next raid'],
      ['Just feed them', '{m}. Everybody hears. +1 favour'],
      ['Tell them {x} did it', 'They go yell at {him}. If they buy it'],
    ],
    {
      hire: "+They showed up early. They've got their own gloves. One of them's named Tiny and you know how that goes.",
      feed: '+Forty bowls of chili. “They cried,” says Murray. “I cried. It was the onions. Yep.”',
      yell: "+Forty guys in reflective vests are standing in {x}'s yard asking about overtime.",
      nobuy: "They didn't buy it. One of them's married to {x}'s cousin. “Yep,” says Murray. “Small town.”",
    },
  ],
  jas_truck: [
    "I'm behind a {x} truck on the grid road. He's loaded, he's lost and his tailgate's open. What do I do? Over.",
    [
      ['Grab what falls off', '{n}, if he never looks back'],
      ['Flag him down', '{x} hears you were decent'],
      ['Follow him home', "See the traps on {x}'s next street"],
    ],
    {
      grab: '+Three boxes of pipe fittings and a canoe. Long story. Very long canoe. Over.',
      seen: '“He waved,” says Jas. “I waved. He wrote something down. Over.”',
      flag: '+I tied his tailgate shut with a skate lace. He tried to pay me in gum. I took the gum. Over.',
      follow: '+He drove right into the yard. I can see everything. I can see a guy brushing his teeth. Over.',
    },
  ],
  jas_ditch: [
    "I'm in the ditch. It's a nice ditch. Your gravel's also in the ditch. Over.",
    [
      ['Pay for a tow', '{n}. Jas brings a squad next raid'],
      ['Ask {x} for a tow', 'Free, if {he} is in the mood'],
      ['Stay. Be a lookout', 'Jas sees who drives by. It is cold'],
    ],
    {
      tow: "+I'm out. The ditch and I have agreed to see other people. I owe you a ride. Over.",
      ask: '+{x} came in person, with a chain and a lot of opinions. I\'m out. Over.',
      no: '“{x} drove by,” says Jas. “Slowly. Twice. With the window down. Over.”',
      look: "Copy that. Two vans, a grader and a moose. I drew where {x}'s guys were digging. The moose wasn't with them. Over.",
    },
  ],
  mole2: [
    "So who's the leak? You can throw one of them out tonight. Pick right and it stops. Pick wrong and, well. They make your coffee.",
    [
      ['Tanya', 'If it was her, the leak stops'],
      ['Murray', 'If it was him, the leak stops'],
      ['Jas', 'If it was Jas, the leak stops'],
    ],
    {
      right: "“Yeah,” I said, “they know.” Long silence on the other end. They're going to call you. Pick up.",
      wrong: "Oh. Oh no. I saw their face. That wasn't a guilty face. That was the other kind.",
    },
  ],
  mole3: [
    "Yeah. It was me. {x} paid off my truck. I hated it. I hated it the whole time.",
    [
      ['Get out', 'Your plans are safe. You are one short'],
      ['Then lie to {x} for me', '{He} guards the wrong place next time'],
      ['Everybody messes up', 'They stay. They owe you everything'],
    ],
    {
      out: "They left the keys on the hood. And the good thermos. That's how you know they meant it.",
      lie: '“I can do that,” they say. “I\'m good at it. Sorry. That came out wrong.”',
      stay: '+They don\'t say anything. An hour later your whole driveway\'s shovelled. And the neighbour\'s. And the road.',
    },
  ],
  mole4: [
    "You think it was ME? After the chili? After all of it?",
    [
      ["I'm sorry", '{n} and you say it twice'],
      ['I had to ask', "It'll be quiet in the truck for a while"],
      ['It was {x} who said so', 'Blame {him}. It is half true'],
    ],
    {
      sorry: 'They make you say it again. Then they make you say it in front of the others. Then it\'s okay.',
      had: 'They hand you your coffee. It\'s got salt in it. Nobody says anything about the salt.',
      blame: '“{x} said that?” They\'re putting on a coat. “I\'ll be right back.”',
    },
  ],

  // ----- when something happens to the whole town -----
  ev_cold: [
    "It's minus 41. My truck won't start, yours won't, {x}'s whole fleet won't. You thinking what I'm thinking?",
    [
      ['Go on foot', "{x}'s guards are frozen in"],
      ['Boost {his} trucks', '{n}. {x} remembers who came out'],
      ['Stay in bed', 'Nobody raids anybody for {half}'],
    ],
    {
      foot: '“Yep,” says Murray, and puts on a second pair of everything.',
      boost: '+Nineteen boosts. Somebody gave you a muffin. {x} didn\'t say thank you. {He} said “huh”. That\'s close.',
      bed: "+You can hear the snow squeak from in here. Nobody in town's doing anything. Best day of the year.",
    },
  ],
  ev_playoff: [
    "It's game seven. {x}'s guards are all in my canteen and they just bought nachos. Nobody buys nachos if they're leaving.",
    [
      ['Go now', '{x} has half the guards at home'],
      ['Another round for them', '{n}. They talk. You learn the traps'],
      ['Watch the game', "Everybody likes you more. It's game seven"],
    ],
    {
      go: "“Go, go,” says Tanya. “It's two-two and they've still got the cheese kind left.”",
      round: '+They told me everything. One of them drew it in cheese. I took a picture, then he ate it.',
      game: '+Overtime. You hugged Dozer. You hugged a guy you think is Short Larry. He came up to your shoulder. He was sitting.',
    },
  ],
  ev_game: [
    "Puck's down. {x}'s guards are all in my canteen, yelling at my TV. It's a nineteen-inch. They've been at it since the anthem.",
    [
      ['Go now', '{x} has half the guards at home'],
      ['Another round for them', '{n}. They talk. You learn the traps'],
      ['Watch the game', 'Everybody likes you more for it'],
    ],
    {
      go: "“Go, go,” says Tanya. “There's a period and a half left and I just put the wings on.”",
      round: '+They told me everything. One of them drew it in ketchup. I took a picture, then he dipped a fry in it.',
      game: '+You yelled at the ref with eleven people who would normally rob you. Nobody robbed anybody till the final horn.',
    },
  ],
  ev_dark: [
    "That wasn't me. I know how that sounds. The whole town's dark and it WASN'T me and nobody believes me.",
    [
      ['I believe you', "She won't forget that"],
      ['Tell them it was you', 'She takes the credit. All of it'],
      ["Let's use it", 'Next street you hit, their guns start dark'],
    ],
    {
      believe: '+“You do?” Nikki\'s quiet. “Nobody ever... okay. I have to go. There\'s something in my eye. It\'s the dark.”',
      credit: '+“I mean,” says Nikki, “it WOULD be my best work.” By morning she\'s signing flashlights. Dozer and Duke are furious with her.',
      use: '+Finally, somebody with VISION. Get it? Because nobody has any.',
    },
  ],
  ev_stop: [
    "Check stop on 44 Street. {x}'s whole crew's sitting in it. They're doing the walk-in-a-straight-line thing. Over.",
    [
      ['Hit {x} while they wait', 'Half the guards at home'],
      ['Bring everybody coffee', '{n}. {x} and the cops like you'],
      ['Take the grid roads', 'Nobody finds you for {half}'],
    ],
    {
      hit: "Copy that. Big guy's on his third try at the line. You've got time. Over.",
      coffee: '+Twelve double-doubles. Somebody official said “much obliged”. {x} said nothing, but took two sugars. Over.',
      grid: "+Lights off, windows down, steering by smell. Nobody's following us. We're also a bit lost. Over.",
    },
  ],
  ev_oil: [
    "Oil's up. I've been smiling since breakfast and it hurts. Sell me {b} of yours at today's price, before tomorrow finds out.",
    [
      ['Sell', '{b} oil for {n}'],
      ['Wait for tomorrow', 'A better price, or a worse one'],
      ['Sell him water', '{n} for nothing. If he never tastes it'],
    ],
    {
      sell: "+There. We've both robbed each other. That's what they call a market.",
      up: "+It went up again. Duke's stopped smiling. You've started. He pays.",
      down: 'It came down overnight. Duke sends you a card with a sad barrel on it, and a small cheque.',
      water: "+He put it in his own truck. You might want to stay off the road behind him. He's going to be there a while.",
      taste: "-I've been in oil for thirty years. I know what a creek tastes like.",
    },
  ],
  ev_hail: [
    "Hail! Golf balls! It dug up half of {x}'s yard. You can see where every charge is buried. It's like a map. Over.",
    [
      ['Draw the map', 'See every trap on your next {x} raid'],
      ['Call {x} about it', '{He} owes you. No map'],
      ['Check our own yard', '{n}. Your guns are ready for anything'],
    ],
    {
      map: '+Drew it on a pizza box. The olives are the charges. Over.',
      call: '+{x} ran out there with a shovel and a pot on {his} head. Said thanks. Said it from under the pot. Over.',
      yard: "+Murray banged out every dent. Except one. He says that one's shaped like Saskatchewan. Over.",
    },
  ],
  ev_ex: [
    "Ex week! Rides, mini donuts, three gangs in one beer tent. I'm taking bets and I'm not proud. What'll it be?",
    [
      ['Bet on the chuckwagons', 'Win {m} or lose {n}'],
      ['Ride the wheel with {x}', "{He} isn't scared. Nobody mention it"],
      ['Rob the ticket booth', '{m}, or everybody sees you'],
    ],
    {
      win: "+Number four by a nose! It wasn't even his nose. Here's your money. Buy a donut.",
      lose: 'Your horse stopped to look at the crowd. He seemed happy. I can\'t even be mad at him.',
      wheel: "+Stuck at the top for ten minutes. {x} held your arm the whole time and says you'll never speak of it.",
      rob: "+You walked out with the cash box under a stuffed bear. The bear's got a name now.",
      seen: 'You robbed it during the national anthem. Everybody was facing you.',
    },
  ],
  ev_border: [
    "Somebody moved the border markers again. {home} is on the no-sales-tax side now. Don't ask who did it. My back hurts.",
    [
      ['Open late', 'Your stores make double for {half}'],
      ["Move them into {x}'s yard", '{He} gets the tax man. Might see you'],
      ['Move them back', 'The town hates paperwork. +2 favours'],
    ],
    {
      open: "+There's a lineup around the block. A guy drove in from Saskatoon for a toaster. He bought two.",
      yard: "+{x}'s explaining things to a man with a clipboard. The man has a second clipboard.",
      seen: "{x} watched you drag a steel marker across the lawn for forty minutes. {He} brought a chair.",
      back: '+Every cashier in town just put their head down on the counter and breathed out. They know it was you.',
    },
  ],
  // ----- the guide, on your first day (guide.js), and the hello of somebody you have met -----
  guide: [
    "Nice block. I'm the guy people call when something goes wrong, and it's about to. Dozer McGraw saw you move in. Ten of his people are on their way over. Want a hand?",
    [
      ['Walk me through it', 'About five minutes. You can hang up any time'],
      ["I've got this", 'He is in the gear menu if you change your mind'],
    ],
    {
      yes: "+Good. Step outside. I'll stay on the line.",
      no: "Sure you do. That's what the last guy said. He had a nice block too.",
    },
  ],
  hello2: [
    "Me again. So you've met Dozer. Nikki and Duke are worse, they just smile more. You have to live next to all three of them. How do you want to start?",
    [
      ['Friendly', 'All three warm up a little. +2 favours'],
      ['Loud', '2 extra squads on your next raid'],
      ['Quiet', 'Next street you hit, their guns start dark'],
    ],
    {
      nice: "+Nice. I'll tell them you said hi. I'll tell Dozer slowly.",
      loud: "+Two squads. Friends of my cousin. They don't know what it's about and they don't care.",
      quiet: '+I like you already. I know a guy with bolt cutters. First street you hit, the lights go out.',
    },
  ],
};

// ---------- what you say back when somebody warns you (the same three answers in four warning calls) ----------
export const TELLING = {
  ask: {
    1: {
      bad: [
        "You ask him. “Yeah,” says Dozer. “I was gonna. Kyle told you, didn't he.” He sounds almost relieved.",
        'You ask him. “That is a fair question,” says Dozer. “Thank you for asking it.” Dozer has never thanked anybody.',
      ],
      ok: ["+You ask him. “No,” says Dozer. “I'd tell you.” And he would. That's the thing about him.", "+You ask him. “What? No. Did Kyle say something? KYLE.” You hear a chair fall over. You're fine."],
    },
    2: {
      bad: ['You ask her. “No. Why would you ask me that.” No joke. Not even a small one.', "You ask her. “Nope.” You wait for the joke. You wait a bit longer. There isn't one."],
      ok: ["+You ask her. “Ha! You're cute when you're scared.” She sings the rest of the call.", "+You ask her. “Me? Never. Not on a weekday.” She snorts. You can hear the chips."],
    },
    3: {
      bad: [
        "You ask him. “My friend. Where is this coming from, my friend?” That's two friends. That's one too many.",
        "You ask him. “Break it? My friend, I'd sooner sell my hat.” He sold a hat on Tuesday.",
      ],
      ok: ["+You ask him. “I have it down until the end,” says Duke. “I'd be two minutes early to my own funeral.”", "+You ask him. “I've already paid for the stamp,” says Duke. “I don't waste stamps.”"],
    },
  },
  ready: [
    '+Murray runs a second line to the guns and sits down in front of it with a thermos. Your guards are wide awake. Let them come.',
    '+Murray welds the breaker box shut and parks his truck across the gate. Your guards have coffee and bad moods. Good.',
    "+Everybody's up and everybody's dressed. Murray's on top of the breaker box with a crossword. He's stuck on five down.",
  ],
  lie: {
    yes: [
      "+You let it slip that the vault's at the gravel pit this week. {x} writes it down. You can hear the pen.",
      "+You tell Jas, loudly, at Timmies, that the vault's at the gravel pit now. One of {x}'s guys is at the next table. He stops chewing.",
    ],
    no: ["“The gravel pit,” says {x}. “Sure.” {He} didn't believe a word, and now {he} knows that you know.", "“Which gravel pit?” says {x}. You hadn't thought about which one. {He} had."],
  },
};

// ---------- deals you can start. say = what you get, yes and no = what they answer ----------
export const DEAL = {
  truce: {
    name: 'Call a truce',
    say: 'Nobody hits nobody for {for}.',
    act: 'Ask for it',
    yes: {
      1: ["+Okay. {for}. I'm shaking your hand through the phone. Feel that? That's me shaking it.", "+Good. Kyle was getting tired. I'm not tired. It's Kyle.", "+Okay. Truce. I'm telling everybody. KYLE! TRUCE! He dropped something."],
      2: ["+Fine. {for}. But I'm keeping the ladder on the van. It's decorative.", "+A truce! Look at us. I'll tell my guys to put your mail back.", "+Okay, truce. I'm wiping your garage code off the whiteboard. I'll remember it anyway."],
      3: ['+Agreed. {for}. I have a form for it. I have a form for most things.', "+Very good. I'll have it typed up. You may keep the pen. No. Actually, I'll need the pen.", "+I accept. I had a whole evening planned against you. I'll play cards instead."],
    },
  },
  longer: {
    name: 'Make the truce longer',
    say: 'Adds {for} to the truce you have.',
    act: 'Ask for it',
    yes: { 1: ["+Sure. It's been nice. Don't tell anyone I said nice.", "+Yeah, keep going. I've been getting so much firewood done."], 2: ["+Aw, you like me. Okay. Longer. This is the longest I've been good since grade four.", "+More? Okay. But if I start knitting, that's on you."], 3: ['+Renewed. At the old price. I must be getting soft.', "+Extended. I've drawn a line through the old date. It's a very neat line."] },
  },
  gang: {
    name: 'Gang up on somebody',
    say: '{k} squads join your next raid on the one you pick.',
    act: 'Ask for help',
    yes: {
      1: ['+{x}? Yes. I\'ve been waiting for somebody to say {x}.', "+I'm in. Why, though? No. Don't tell me. Don't care. In.", "+{x}'s been asking for it. Not out loud. With {his} face."],
      2: ["+{x}! Oh, I've got so many ideas. Some of them are even legal.", "+Yes! I already have {x}'s garage code. I have everybody's garage code.", '+{x}? Oh, this is my favourite day. Hang on, I need a different jacket.'],
      3: ['+{x}. Well. I do have three squads standing around costing me money.', "+Against {x}? I'd have done it for free. You didn't hear that.", "+Very well. I'd only ask that we leave {his} windows. I sold {him} those windows."],
    },
  },
  prot: {
    name: 'Pay for protection',
    say: '{n} every {half}. They leave you alone and stand guard.',
    act: 'Pay up',
    yes: { 1: ["+I'd protect you for free. Don't tell me that. Forget I said that. {n}.", '+So I just stand there? At your place? For money? I do that anyway.'], 2: ["+You're paying me to protect you from me? This is the best job I've ever had.", "+Deal! I'm now your problem AND your solution."], 3: ['+A subscription. Lovely. It renews by itself. Everything good does.', "+Splendid. You'll barely notice it. That's how the good ones work."] },
  },
  shake: {
    name: 'Ask for protection money',
    say: 'They pay you {n} every {half}. You leave them alone.',
    act: 'Lean on them',
    yes: {
      1: ["Okay. But I'm calling it rent. And I'm telling Mom it's rent.", "Fine. But it's a loan. That I don't get back. That's what a loan is, right?"],
      2: ["Ooh, you've got a scary voice. Fine. First one's in your mailbox. Don't shake it.", "I'm being robbed! By phone! In daylight! I'm almost proud of you."],
      3: ["I usually sit on the other side of this talk. It's drafty over here. Very well.", "I see. I'd like it noted that I'm paying under protest, and on time."],
    },
  },
  stop: { name: 'Stop paying them', say: 'No more {n} every {half}. They will notice.', act: 'Stop paying', yes: { 1: ['“Oh,” says Dozer. “Okay.” He puts his coat back on.'], 2: ['“Free trial\'s over, hey?” says Nikki. She\'s smiling. You can hear it.'], 3: ['“Cancelled,” says Duke. “I\'ll need a reason for my records. I\'ll write “brave”.”'] } },
  buy: {
    name: 'Buy {st}',
    say: '{n} and it is yours, right now.',
    act: 'Make the offer',
    yes: { 1: ["Okay. There's a guy living in the shed. He comes with it.", 'Fine. Take it. The furnace makes a noise. You hit it, it stops.'], 2: ['+Sold. I left you something in the walls. Kidding. Listen closely at night, though.', "+It's yours! The third stair creaks. I only know that from visiting. At night."], 3: ["+A cash buyer. You're a rare bird. Sign here, and here, and smile.", "+Sold. I'd have taken less. I'm telling you that so you'll lie awake."] },
  },
  sell: {
    name: 'Sell {st}',
    say: 'You get {n}. They get your street.',
    act: 'Offer it',
    yes: { 1: ["+Yes. Yeah. I'm bringing the hot tub over tonight.", "+Bought it. Can I knock stuff down? I'm gonna knock stuff down."], 2: ['+Ooh, real estate. Do I get the neighbours too? I want the neighbours.', "+Mine! I'm painting every door black. You won't even be able to find it."], 3: ["+I'll take it. I had the sign made last week. I like to be ready.", "+Done. I already own everything around it. Now it's a set."] },
  },
  loan: {
    name: 'Borrow money',
    say: '{n} now. You bring back {m} in {for}.',
    act: 'Ask for it',
    yes: { 1: ["Here. It's in a boot. I want the boot back too."], 2: ["+{n}! In small bills, and some medium bills. I'll text you when it's due. I'll text you a lot."], 3: ['+I thought you\'d never ask. I\'d actually already written the cheque.', "+Certainly. Sign where I've put the little arrows. There are nine little arrows."] },
  },
  payback: { name: 'Pay back the loan', say: '{m} and you are even.', act: 'Pay it', yes: { 1: ["+We're even. Where's my boot?"], 2: ["+Aw. I had such plans for that debt."], 3: ['+To the dollar. I\'ll have the paper framed.', "+Paid in full. I'm a little sad. I'd picked out which truck I wanted."] } },
  due: {
    name: 'Ask for your money',
    say: 'They owe you {m}.',
    act: 'Ask for it',
    yes: { 1: ["+Right. Yes. I had it in my other pants. Here.", "+Yeah, yeah. Kyle's bringing it. Count it. It's Kyle."], 2: ["+Ugh. I was hoping you'd forget. I was SO hoping. Here.", '+Fine! Take it! I was going to buy a fog machine.'], 3: ['+As agreed, with a little on top for waiting. I know how it is.', "+Here it is, to the cent. I've rounded nothing. It pained me."] },
  },
  hire: {
    name: 'Hire {k} of their squads',
    say: '{n}. They join your next raid, whoever it is on.',
    act: 'Hire them',
    yes: { 1: ["+You can have the night guys. Feed them before. Not after. BEFORE.", "+Take two. One's named Steve. Don't call him Steve."], 2: ["+You can rent four of them and a guy we call Spooky. Don't ask him why. He'll show you.", "+Rented! They're quick, they're quiet, and they'll eat everything in your fridge."], 3: ['+They\'re billed by the hour. An hour is fifty minutes.', "+They'll be there at seven sharp. If they're early, that's extra."] },
  },
  oilout: { name: 'Sell them oil', say: 'Your {b} oil for {n} cash.', act: 'Sell it', yes: { 1: ['+Good. The loader drinks.', "+Yeah, pour it in the thing. The other thing. That's a pool."], 2: ["+Oil! For what? For science. Don't look at my shed.", '+Ooh. Slippery. I have SO many plans for this.'], 3: ['+A fair price. I\'ll only make a little on it. A little of a lot.', "+I'll take it. I hear the price goes up on Thursday. They heard it from me."] } },
  oilin: { name: 'Buy their oil', say: '{n} cash for {b} oil.', act: 'Buy it', yes: { 1: ["+Take it. It's been under the porch. It's good porch oil.", "+Here. Some of it's on me. I fell. It's still good."], 2: ["+It's definitely oil. I'd say I'm nearly sure.", "+Fresh from somebody's tank. I won't say whose. You'd feel weird."], 3: ['+Delivered by four. There\'s a delivery charge. There\'s always a delivery charge. I\'ve hidden it in the price.', "+It's yours. I've sold that barrel to four people, but you're the one who gets it."] } },
  gift: {
    name: 'Send a gift',
    say: '{w}. {n}.',
    act: 'Send it',
    item: { 1: 'A case of beef jerky', 2: 'A very good flashlight', 3: 'A bottle with dust on it', 4: 'A roll of parking coupons' },
    yes: {
      1: ['+Jerky. JERKY! Kyle, get away from it.', "+It's gone already. It was good. Thank you. I don't know what else to say. Thank you.", '+You got the HOT kind. Nobody remembers the hot kind.'],
      2: ["+You got me a FLASHLIGHT? It has a red mode! For SNEAKING! You get me.", "+Another one? I'm going to have to start liking you on purpose.", "+It's so BRIGHT. I can see what I did to your fence from here."],
      3: ["+1988. My hat's off. It's really off. That's how good it is.", '+You remembered the label. I said it once, in August.', '+How thoughtful. I looked up what it cost. It was very thoughtful.'],
      4: ['+Parking coupons! Do you know what those go for? I do. I print them.', "+For me? I get people stuff. People don't get me stuff. This feels weird. I like it.", "+Coupons! I'm set till March. Did I say thanks? I don't say thanks. Thanks."],
    },
  },
  sorry: {
    name: 'Say sorry',
    say: '{n}, and you mean it. Works best the first time.',
    act: 'Say it',
    yes: {
      1: ["Okay. I'm still mad, but it's a smaller mad. It's like a truck-sized mad. It was a loader.", 'You said sorry first. I had a whole speech ready. Now I just have a whole speech.'],
      2: ["Apology accepted. I recorded it. I'm making it my ringtone.", "Okay. I'm putting your stuff back. Most of it. The good lamp lives here now."],
      3: ['Accepted. I\'ve moved you from one list to another list. It\'s a better list.', "An apology with money in it. That's how they should all come."],
    },
  },
  end: {
    name: 'Call off the truce',
    say: 'You tell them first. Nobody calls you a rat.',
    act: 'Call it off',
    yes: {
      1: ["“You told me to my face.” He's quiet. “Okay. Give me ten minutes to put my good boots on.”", "“Okay,” says Dozer. “You could've just done it. You didn't. I'll wave before I hit you.”"],
      2: ["You're breaking up with me over the PHONE? Wow. Okay. Respect. I'm turning your heat off.", "You're ENDING it? Properly? With a phone call? Who raised you? They did great."],
      3: ["Notice received. That's very proper of you. I had you down as the other kind.", "Very well. The paper goes in the shredder. I'll be keeping the shreds."],
    },
  },
  stay: {
    name: 'Tell them to stay home',
    say: 'Their squads sit the next raid out. No hard feelings.',
    act: 'Tell them',
    yes: { 1: ["“But I got my boots on,” says Dozer. He takes them off. It takes a while."], 2: ["“Aw. I had snacks,” says Nikki. A bit too quick. “How'd you... never mind.”"], 3: ["“As you wish,” says Duke. “I'll tell the other gentlemen the evening's off.” What other gentlemen?"] },
  },
  ask: { name: 'Ask if we are good', say: 'Listen to how they say it.', act: 'Ask' },
  lie: { name: 'Feed them a lie', say: 'Say your vault is somewhere else this week.', act: 'Say it' },
  // the Fixer
  job: { name: 'Ask for a job', say: 'Something quiet that pays. One at a time.', act: 'Ask him', yes: { 4: ['+Funny you should ask. I just got one in. Look at the note.', '+I have one. Nobody else wanted it. That\'s not a warning. It\'s a bit of a warning.', "+Yeah, I've got something. It's a bit weird. They're all a bit weird. Look at the note."] } },
  info: {
    name: 'Buy a look',
    say: 'See every trap on your next raid on the one you pick.',
    act: 'Buy it',
    yes: { 4: ["+My cousin reads the meter over there. He counted things. He's very good at counting for a man with nine fingers.", "+I sent a guy over there to look for his cat. He doesn't have a cat. He drew you a map.", "+There was a birthday party next door. My nephew's a clown. He saw everything."] },
  },
  dark: {
    name: 'Cut their power',
    say: 'All their guns stay dark for the first {k} seconds.',
    act: 'Do it',
    yes: { 4: ['+I know a guy with bolt cutters and no hobbies. Next street of {x}\'s you hit, the lights go out.', "+A squirrel's going to get into that transformer. Big squirrel. Drives a van.", '+Consider it unplugged. The cord had a label on it. People are too trusting.'] },
  },
  heat: {
    name: 'Drain the block heaters',
    say: 'Dead batteries. A lot fewer squads at their next street.',
    act: 'Do it',
    yes: { 4: ["+Every truck {x} owns is going to go “click”. Just “click”. All morning.", "+A guy's going to walk down {x}'s street and unplug every truck. He does it for fun. I pay him anyway.", "+Minus thirty and nothing's plugged in. {x}'s guys are going to be looking for the bus. We don't have a bus."] },
  },
  bribe: {
    name: 'Bribe a guard',
    say: 'He points at the traps and leaves 2 guns switched off.',
    act: 'Pay him',
    yes: { 4: ["+He wanted a snowmobile. We settled on half a snowmobile. He'll leave two guns off and a light on.", "+He said no. Then he said how much. Two guns off, and he'll cough when you get near a trap.", "+He's got a boat to pay off. He'll point at things with his elbow. Two guns won't wake up."] },
  },
  fake: {
    name: 'Send a fake text',
    say: 'Their Boss drives to the wrong town for the night.',
    act: 'Send it',
    yes: { 4: ["+I told {x} there's a cousin stuck in Vermilion. {He}'s already past the highway sign. {He} took the good guards along.", "+{x} thinks there's a free truck in Wainwright. {He} left so fast {he} forgot {his} hat.", "+I told {x} they're giving away pipe in Edmonton. {He} took a trailer and the good guards."] },
  },
  snow: {
    name: 'Fake a snow day',
    say: 'Their guards sleep in: {k} seconds before they wake up.',
    act: 'Call it in',
    yes: { 4: ["+I called the radio. I did the voice. There's no work today at {x}'s. It's a beautiful day. Nobody's checked.", "+Snow day at {x}'s. It's sunny out. They're guards, they're not weathermen.", "+I told them there's a burst pipe and to sleep in. One of them said thank you."] },
  },
  pin: {
    name: 'Start a fight',
    say: 'A truck burns tonight. You pick who gets blamed.',
    act: 'Do it',
    yes: { 4: ["+I left {x}'s hat beside it. {He} has eleven of that hat. {y} is already yelling.", "+One truck, one match, one hat. {y} found the hat. I'd say it's going well."] },
    no: { 4: ["Small problem. The hat had your name in it. Who writes their name in a hat? {x} and {y} both know.", 'So the guy I sent got lost, and he asked {x} for directions. With the gas can. {x} and {y} both know.'] },
  },
  head: {
    name: 'Put a price on somebody',
    say: '{n}. Somebody takes a street or two off them.',
    act: 'Pay for it',
    yes: { 4: ["+Word's out. {y} is already stretching. {x}'s going to have a very long night.", "+There's money on {x} now. You'd be amazed how many people own a truck and have a free evening."] },
  },
  whodid: {
    name: 'Find out who did it',
    say: 'He asks around about what happened to you.',
    act: 'Ask around',
    yes: { 4: ["+It was {x}. Everybody was meant to think it was {y}. I know because I sold the ladder.", "+It was {x}. What they left behind was {y}'s, on purpose. It's an old trick. I've sold it twice."], 5: ["+It was {x}, like you thought. No tricks. Just {x}, being {x}.", "+It was {x}. Didn't even hide it. I respect that. Don't tell {him}."] },
  },
  clean: {
    name: 'Clean my name',
    say: 'The Rat tag goes away. He tells it differently.',
    act: 'Clean it',
    yes: { 4: ["+In the new version, you were saving a kid from a grain truck. Don't oversell it. Just look tired.", '+Everybody thinks it was a guy named Gord now. There is no Gord. Poor Gord.'] },
  },
  check: {
    name: 'Check my crew',
    say: 'He finds out if one of your three is being paid.',
    act: 'Check them',
    yes: { 4: ["I followed the envelope. It's {w}. I'm sorry. I like {w}. Everybody likes {w}.", "It's {w}. I saw the cash. I wish I hadn't. We had soup on Tuesday."], 5: ["+They're clean. All three. Murray thought I was a raccoon, but he's clean.", "+Nothing. They're loyal. Jas talks to the truck, but that's not a crime."] },
  },
  hide: {
    name: 'Hide me for a while',
    say: 'Nobody can find your street for {half}.',
    act: 'Hide me',
    yes: { 4: ["+I turned the street signs around. There's a pizza guy crying on your corner. It's working.", "+For the next {half}, your street's a field. If anybody asks, there are cows."] },
  },
  // your squad
  lunch: {
    name: 'Buy lunch',
    say: '{n}. They earned it.',
    act: 'Buy it',
    yes: {
      5: ['+You bought lunch. From me. At my canteen. That\'s the sweetest dumb thing anybody\'s ever done.', '+Extra cheese, on me. On you, I guess. You paid.', "+You're eating too, right? Sit. SIT."],
      6: ['+“Yep,” says Murray. He has two. He puts a third one in his coat.', "+“Good,” says Murray, about the sandwich. It's the most he's ever said about anything.", '+Murray nods at you. Then he nods at the sandwich. The second nod was warmer.'],
      7: ['+Copy that, lunch received. Repeat, lunch received. It was good. Over.', "+Got the burger. Eating the burger. Burger's gone. Over.", "+No pickles. You remembered. I'm fine. There's gravel in my eye. Over."],
    },
  },
  help: {
    name: 'Ask for a hand',
    say: '{k} on your next raid.',
    act: 'Ask',
    yes: {
      5: ["+Let me turn the fryer off. I'm bringing six moms. You don't know fear till you've seen hockey moms.", "+Say no more. I've got the loud whistle and half the bench is coming.", "+I was hoping you'd ask. I've had a DAY. Where do you want us?"],
      6: ['+“Yep,” says Murray. You hear a torch click. “Yep.”', "+“Yep.” He's already in the truck. He's been in the truck since noon.", "+“Yep. I'll bring the big torch,” says Murray. You didn't know there was a small one."],
      7: ["+Rolling. I've got a full crew and a half tank. I'll be there in ten. Nine if I don't signal. Over.", "+Turning around. In traffic. People are honking. It's fine. Over.", "+Copy. Dumping the gravel. Dumped it. I'll tell you where later. Over."],
    },
    no: {
      5: ["I've got a tournament and two birthday parties. I can't. Ask me after the cake.", "It's chili night. If I leave, they'll serve themselves. You don't want to see that."],
      6: ['“Nope,” says Murray. You\'ve never heard that one before.', "“Can't,” says Murray. “Knee.” He waits. “Other knee.”"],
      7: ["Negative. I'm hauling till supper and I'm a bit mad at you. Mostly the first one. Over.", "Can't. I'm in the ditch. It's a different ditch. Over."],
    },
  },
  hear: { name: 'What do you hear?', say: 'She hears everything at that canteen.', act: 'Ask her' },
  ready: {
    name: 'Get ready for trouble',
    say: '{n}. Guards up, guns on a backup line for {half}.',
    act: 'Get ready',
    yes: { 6: ['+“Yep,” says Murray. He runs a second line to every gun and sits down in front of it with a thermos.', "+Murray's put a lawn chair on the breaker box. He's got a sandwich. Nobody's getting past the sandwich.", '+“Yep.” He welds the breaker box shut and parks his truck across the gate.'] },
  },
  scout: {
    name: 'Drive by one of them',
    say: 'See the traps on your next raid on the one you pick.',
    act: 'Send Jas',
    yes: { 7: ["+Drove by twice with the window down, singing. Nobody looks at a person who's singing. I've got it all. Over.", '+Went by with my four-ways on, like I was lost. I was a bit lost. I saw everything. Over.', '+Parked across the road and ate a whole pizza. Nobody looks at a guy with a pizza. Got the lot. Over.'] },
    no: { 7: ["They made me. I waved. I shouldn't have waved. They know we're looking. Over.", 'Truck backfired right out front. They all looked. One of them waved. They know. Over.'] },
  },
};
// what Tanya tells you when you ask what she hears
export const HEAR = {
  quiet: ["Nobody's planning anything tonight. They all ordered the soup. Nobody robs anybody on soup.", "Slow night. Two guys arguing about snow tires. That's it. You can breathe.", 'Nothing. Dozer fell asleep in the bleachers and they just cleaned around him.'],
  plan: ["{x}'s table went quiet when I came over with the ketchup. Twice. They're up to something, and you're the something.", "{x} bought everybody's coffee and told them to sleep early. Nobody does that for fun.", 'Somebody drew your street on a napkin. {x} ate the napkin when I came by. ATE it.'],
  way: ["{x}'s whole table got their coffees to go. All of them. At once. I'd look out the window.", "{x}'s crew left their fries. HOT fries. They're on their way to you, I'd bet the fryer on it."],
  owes: ['{x} asked me how much you\'ve got in that vault. I said how would I know. {He} tipped me anyway.', '{x} was telling people how full your vault is. {He} had a number. It was close.'],
  feud: ["{x} and {y} sat at different ends. Somebody threw a bun. If you ever wanted to pick one, it's tonight.", "{x} won't stand in the same line as {y}. There's only one line. It's been a long night."],
};
// why they say no: the real reason decides the line
export const NO = {
  rat: { 1: ["-You broke your word to {x}. I heard. Everybody heard. Come back when it stinks less.", "-Kyle made a sign for our door. It says NO RATS. It's about you. He drew you on it."], 2: ["You sold out {x}. So you'd never sell me out, right? Right. No.", "I only work with one backstabber at a time, and it's me."], 3: ['-I read about you and {x}. I don\'t sign things with people I\'ve read about.', "-People talk, you know. About you, they don't even lower their voices."] },
  hit: { 1: ["-You hit {st}. There's still a hole in it. Ask me when there isn't a hole.", "-You came through {st} and you didn't even wipe your feet. No."], 2: ["You were in {st} an hour ago. With a truck. And now you want to TALK?", "I'm still sweeping up {st}. Ask me when I stop finding glass in my chips."], 3: ['-You\'ve just been through {st} with a tank. Let\'s both pretend you didn\'t call.', "-I have four men repairing {st} as we speak. I'm billing you in my head."] },
  hate: { 1: ["-No. I don't like you. That's the reason. That's the whole reason.", '-I already hung up. This is me calling back to say no.'], 2: ['No. I had to sit down, I was laughing so hard. No.', "I'd rather babysit Kyle."], 3: ["-I'd sooner do business with the weather.", "-I keep a list of people I'd say yes to. You're on the back of it, upside down."] },
  strong: { 1: ["Why? I'm winning. You don't stop when you're winning. Mom says that. About bingo.", 'What do I need you for? I got everything. Look at all this everything.'], 2: ["I would, but I'm kind of on a roll here. Ask me when I'm losing. It looks good on me.", "When I'm up, I don't share. When I'm down, I don't pick up. So."], 3: ["You have little to offer and I have a great deal. You see the trouble.", "I'm a big fish. You're a nice pond. Let's leave it there."] },
  price: { 1: ["That's not enough. I don't know what enough is. More than that.", "I'd lose money. I think. Kyle, would I lose money? Kyle says yeah."], 2: ['For THAT? I found more than that in your couch.', 'Cute number. Does it come in bigger?'], 3: ['That\'s an opening number. I\'d like a closing number.', 'I laughed. Then I checked it, and I laughed again.'] },
  friend: { 1: ["{x}'s okay. I'm not doing that to {him}. {He} helped me move.", "Nah. I've got {x}'s generator. You can't hit somebody while you've got their generator."], 2: ["Not {x}. {x} and I have a thing going. It's not a nice thing, but it's ours.", "{x}? No. We're in a good place. It's a parking lot, but it's a good place."], 3: ['{x} and I have an understanding. I\'d have to un-understand it. That costs more than you have.', 'I had lunch with {x} today. It would look rude.'] },
  luck: { 1: ['No. I flipped a coin. Kyle has the coin now, so that\'s final.', "No. I don't know. It's a no day.", "I asked Mom. She said no. She didn't even ask what it was."], 2: ['Nope! No reason. I just like how it feels to say.', "Mmm. No. Ask me again and I'll say it slower.", 'The crows say no. Kidding. I say no. The crows are on your side.'], 3: ["I've slept on it. I slept very well. No.", "Not today. I never say yes on a day I've had fish.", 'I thought about it for a full second. No.'] },
};

// ---------- what they remember about you, in their own words ----------
export const MEM = {
  hi: 'You said hello. Nobody does that',
  road: 'You robbed my trucks',
  toll: 'You paid the toll',
  mouth: 'You told me to come and get it',
  race: 'You beat me light to light',
  brawl: 'Your guy knocked out my guy',
  ice: 'You iced the parking lot',
  furnace: "You fixed Mom's furnace",
  bill: 'You sent my mom a bill',
  snoop: 'You had somebody snooping in my yard',
  tub: 'You let me come get my stuff',
  mine: 'You laughed about {st}',
  soldback: 'You sold me my own street',
  canoe: 'You bought me a new canoe',
  ransom: 'You held my canoe for ransom',
  better: 'You told me to build it better',
  took: 'You took {st} from me',
  flat: 'You flattened {st}',
  tried: 'You tried {st} and went home',
  sting: 'You hit {st} and left a mess',
  held: 'You held me off. Fair fight',
  got: 'I got into your house once. Nice house',
  rat: 'You broke your word to me',
  ratx: 'You broke your word to {x}',
  kept: 'You kept your word the whole way',
  face: 'You told me to my face',
  sorry: 'You said sorry. You paid, too',
  cross: 'You crossed your fingers',
  sign: 'You wrote that sign about me',
  down: 'You took the sign down',
  helped: 'You fought beside me against {x}',
  against: 'You helped {x} against me',
  friendof: 'You hit {x}. I enjoyed that',
  picked: 'You picked me over {x}',
  passed: 'You picked {x} over me',
  warned: 'You warned me in time',
  snitch: 'You warned {x} about me',
  paid: 'You paid up, on time',
  unpaid: 'You never paid me back',
  lent: 'You lent me money when I was broke',
  wash: 'You told me to go wash cars',
  gift: 'You sent me something nice',
  kids: 'You bought the jerseys',
  nokids: 'You said no to nine-year-olds',
  kyle: 'You took Kyle off my hands',
  winch: 'You pulled my loader out',
  fish: 'You brought Nikki to the dugout',
  trailer: 'You gave my trailer back',
  thief: 'You stole my trailer',
  dog: 'You brought my dog home',
  dogmoney: 'You wanted money for my dog',
  look: 'You looked for my dog all night',
  cards: 'You let me win at cards',
  cheat: 'You brought Nikki to the card game',
  debt: 'You let me off the card money',
  nerve: 'You did it without any help',
  bored: 'You were no fun',
  wave: 'You waved at the camera',
  told: 'You told me something true',
  lied: 'You lied to me',
  bought: 'You tried to buy my good mood',
  bag: 'You drove off with the bag',
  basket: 'You got a gift basket. I saw it',
  quiet: 'You kept quiet for me',
  believed: 'You believed me about the blackout',
  thanks: 'You said thank you',
  plow: 'You sold my snow plow',
  shovel: 'You wouldn\'t pay for the plow',
  half: 'You paid half of what you broke',
  frame: 'You framed my bill',
  box: 'You left your things in my yard',
  saw: 'You said you saw nothing',
  plaster: 'You put my bad day on a billboard',
  wedding: "You came to Charlene's wedding",
  toaster: 'You gave Charlene a toaster',
  dance: 'You raided me during the dance',
  away: 'You stayed away during the wedding',
  back: 'You read the back of the page',
  noloan: 'You said “what loan?”',
  street: 'You sold me {st}',
  bstreet: 'You bought {st}, cash',
  key: 'You sold me {st} and kept a key',
  deal: 'You sent the papers back to {x}',
  tarp: 'You let me buy a tarp',
  water: 'You sold me a creek',
  word: "You wouldn't sell {x} out",
  askme: 'You asked me straight out',
  pays: 'You pay every time',
  pays0: 'You stopped paying',
  squeeze: 'You make me pay you',
  fair: 'You said no thanks to free money',
  boost: 'You boosted my trucks at minus 41',
  coffee: 'You brought coffee to the check stop',
  hail: 'You called me about the hail',
  wheel: "We don't talk about the wheel",
  tent: 'You sent me a tent',
  eggs: 'You eat eggs',
  gate: 'You let me guard your gate',
  nocall: "You don't pick up",
  hangup: 'You hung up on me',
  clear: 'You cleared my name',
  fixed: 'You got the rink going again',
  tab: "You paid Murray's tab",
  knees: 'You sent me home when my knees hurt',
  weld: 'You had me welding at minus 40',
  tow: 'You paid for the tow',
  ditch: 'You left me in the ditch',
  saved: 'You came when I called',
  nocome: "You didn't come when I called",
  lunch: 'You bought lunch',
  accused: 'You thought I was the leak',
  forgave: 'You forgave me',
  fired: 'You fired me. Sort of',
  exclusive: 'You pay me to be honest',
  dump: 'You said I was at the dump',
  obit: 'You liked the obituary',
  jobdone: 'You did the job and kept quiet',
  jobno: 'You took a job and let it die',
  crew: 'You fed the laid-off guys',
  marker: 'You dropped a border marker on me',
  booth: 'You robbed the ticket booth',
  lost: 'You lost on purpose, for me',
  knife: 'I got you good that time',
  spared: 'You asked what you owed me',
  raffle: 'You bought me a raffle ticket',
  second: 'You asked who else was on my list',
  bus: 'You sold my bus ticket',
  lunch3: 'You asked about the sandwich',
};

// ---------- texts ----------
// h while you have a deal and they mean it, t when they are about to break it, m when they can't stand you, g when nothing is going on
export const TEXT = {
  1: {
    h: [
      'Your guy waved at my guy. Weird. But okay.',
      'Still a truce. Kyle keeps asking. YES KYLE.',
      "Your truck's ugly. Truce is good though.",
      "Bucket ate a glove. If it's yours, it's not coming back the same.",
      "Drove past your place. Didn't hit it. You're welcome.",
      'Under-nines lost again. 14 to 2. TWO though.',
      'Is it still a truce if I honk? I honked.',
      "Told the boys you're off limits. Kyle wrote it on his hand.",
      "I was mad today and I didn't even drive to your place. Growth.",
      'Saw Nikki by your fence. Honked at her. You owe me a honk.',
      'Truce is going good. I broke my own window to stay busy.',
      "Mom says come Sunday and bring a plate. You don't get the plate back.",
    ],
    t: [
      'Hello. I hope you are having a nice day.',
      "Please let me know if you'll be home tonight.",
      'Just checking in. How is everyone. How is the north wall.',
      'You seem like a good person. I wanted to say that now.',
      'Thank you for the truce. It has been nice.',
      'Please tell Murray he does good work on gates.',
      'Good morning. I hope your family is well.',
      "Please don't worry about the trucks. They are for a different thing.",
      'Could you kindly tell me what time you go to bed.',
      'It was very nice to meet you back then. I mean that.',
      'Sorry to bother you. No reason. Have a good evening.',
    ],
    m: [
      "Saw your truck. Didn't key it. Thought about it.",
      "I'm not texting you. This is Kyle. This is not Kyle.",
      "I drove by your house to be mad at it.",
      "Mom asked about you. I said you moved. You should move.",
      'I got a list. You are on it. It is a short list.',
      "I named a nail after you. I'm hitting it right now.",
      "You're off the Christmas ribs. That's not nothing.",
      "Put your picture on the boards at practice. The kids' shots got way better.",
      "Kyle says I should breathe. I'm breathing. I'm breathing at YOU.",
      "I forget where. I forget when. I don't forget who.",
    ],
    g: [
      'Loader for sale. No it is not. Kyle has my phone.',
      "Who's got a tow strap. Asking for me.",
      "It's minus 28. I'm in shorts. Just saying.",
      'Bucket can open the fridge now. Nobody taught him.',
      "Somebody parked in my spot at the rink. They're still there. They live there now.",
      "My block heater popped the breaker. Whole street's dark and mad. It's my street. I'm mad.",
      'I can lift the back of a half-ton. Not for any reason. Just so you know.',
      "Under-nines WON! 3 to 2! I carried a kid around the rink! It wasn't my kid!",
      'Ate six perogies at the hall. Then six more. Then the lady took the tray away.',
      'Somebody hit the border marker again. It was me. It was there first.',
      "Garage door's stuck halfway. I'm just ducking now. Forever.",
      "What's the word for mad but also hungry. Kyle says Tuesday.",
    ],
  },
  2: {
    h: [
      'Your porch light flickers at 2. Not me. For once.',
      "I counted your guns. You counted mine. We're basically married.",
      'Bored bored bored. Still not hitting you. Look at me grow.',
      "Your wifi password is bad. I fixed it. You're welcome.",
      'I had a dream you were funny. Anyway, truce!',
      'I put your garbage out. You forgot. We need to talk about your garbage.',
      "I'm on your roof but in a truce way.",
      'Your kitchen window was open and I just stood there. Then I CLOSED it. Who am I?',
      'Still at peace. I robbed a vending machine to cope.',
      "Told Duke we had a fight so he'd say mean things about you. He has a LIST.",
      'Truce means I can only look, right? Nice curtains.',
      'I fixed your fence from the outside. I know that fence really well.',
    ],
    t: [
      'Everything is fine.',
      'Hope all is well with you and yours.',
      'Yes. The truce is still on. Why would it not be.',
      'Good evening. Do you sleep with the lights on?',
      'No jokes today. Just tired.',
      'What time does your crew change shifts. Just curious.',
      'Fine. See you around.',
      'Are you at home right now? Yes or no is fine.',
      'Okay. Thanks. Bye.',
      "It's late. You should get some rest.",
    ],
    m: [
      'I made a list of everything you love. It is a short list. I can carry it.',
      'Your smoke detector needs a battery. I took the battery.',
      'Sleep well! I mean it in a bad way.',
      "I know a guy who knows your dentist. That's all. That's the text.",
      "You looked tired today. And yesterday. And through the window.",
      'I moved everything in your garage one inch to the left. Enjoy that.',
      "You've got four locks. I've got all night.",
      "I unplugged something at your place. You'll find out what in the morning.",
      "I told your crew you love surprise parties. You don't get to know when.",
      "Signed you up for a daily newsletter about gravel. There's no way off it.",
    ],
    g: [
      'Found your spare key. Both spare keys.',
      'Ketchup chips are on sale. Nobody tell Dozer.',
      'I bought a drone. Wave at the sky.',
      "The rink cameras don't work. Don't ask how I know. Ask how much.",
      "If a van's outside your place, no it isn't.",
      "Bought a lock to practise on. It's open. Bought another lock.",
      "Power was out on the Saskatchewan side. I have an alibi. It's on the Alberta side.",
      "I taught the crows to bring me shiny things. They brought me Dozer's keys.",
      'Drove to Kitscoty for some quiet. Too quiet. I rang three doorbells and came home.',
      "I won a ham at bingo. I wasn't playing. I was under the table.",
      "There's one house in town I can't get into. It's mine. I locked my keys in.",
      'I sell candles now. In case. In case of what? Just in case.',
    ],
  },
  3: {
    h: [
      'Not one shot fired today. I wrote it down.',
      'Your half of this truce is in good order. So is mine.',
      'Coffee at nine, both of us alive at ten. This is working.',
      'I was offered good money to break our deal. I said no at nine sharp.',
      'I passed your street today. Tidy. I approve.',
      'I had our truce laminated. It was four dollars. I consider it money well spent.',
      "Another quiet day. I've started to enjoy it, which worries me.",
      "Dozer asked me to drop you. I asked him to put it in writing. He's still writing.",
      'Our truce has now outlasted my second marriage.',
      "I've sent you a fruit basket. There's no bill in it. I checked twice, and it hurt.",
      "You returned my wheelbarrow cleaner than I lent it. That's been written down too.",
    ],
    t: [
      'My friend! How are you, my friend. No reason.',
      "We should all be flexible about dates, don't you think?",
      'Remind me, my friend, what exactly did we say?',
      "I was just thinking how well you've done for yourself.",
      "Nothing's written in stone, is it? Ours is only on paper.",
      'I always say a deal is a living thing, my friend. And things pass.',
      "My friend, you've been on my mind. You, your street, the width of your driveway.",
      "I do hope we'll always be friends, my friend. Always is a long time.",
      'Tell me, my friend, would you say you sleep well? Deeply?',
      "No need to read the back of the page, my friend. It's only words.",
    ],
    m: [
      "I've started a folder about you. It's already thick.",
      "I had your street valued. Without you in it, it's worth more.",
      "My men asked about you. I told them soon.",
      'I do not hold grudges. I invest in them.',
      'You cost me {n} this week. I rounded down, out of spite.',
      "I've raised the price of everything you buy. You'll feel it by Friday.",
      'I wrote you out of the Christmas raffle. It was a very good ham.',
      "I asked the bank what you're worth. We had a good laugh.",
      "There's a chair in my office for people like you. It has three legs.",
      "I don't shout. I send one letter. It's in the mail.",
    ],
    g: [
      "I've bought the lot beside the car wash. Nobody knows why yet. I do.",
      'Selling: one grain bin, lightly haunted.',
      'The price of everything went up this morning. That was me.',
      'Charlene wants a pony at the wedding. I told her to pick a cheaper horse.',
      'I found a typo in the phone book. I called them. I called all of them.',
      'Bought a field at auction. It came with a goat. The goat came with opinions.',
      'Somebody paid me in loonies today. Four hundred of them. I counted them twice, for pleasure.',
      'Some people read the small print. The rest are my customers.',
      'The car wash had its best day yet. The whole dirty half of the province came.',
      "I don't gamble. I own the table.",
      'Found a nickel outside the bank. I went in and deposited it.',
      'My tax man retired early. He sends postcards. They just say “why”.',
    ],
  },
  4: {
    g: [
      "Cousin says snow tonight. Other cousin says no. Family dinner's going to be awful.",
      "Guy at Timmies asked about you. I said you were six foot five. You're welcome.",
      "If anybody offers you a boat, it's my boat.",
      "Got a guy selling windshield washer fluid by the barrel. Don't drink it. Someone drank it.",
      'I never said anything about Duke\'s hat. If he asks. About the hat.',
      'Got forty left boots. Same size. If you know a guy.',
      "I don't know anything about the cop's hubcaps. Before you ask. Which you will.",
      "My cousin's selling a snowplow. It's the town's snowplow. Talk to me first.",
      "If a lady calls about a parrot, I'm in Moose Jaw.",
      "Fifty bucks says Kyle's on a roof right now. That's not a bet. I can see him.",
      'I got you a coffee. I drank it. But I got you one.',
      "Two provinces, one street. Park on the wrong side and you're a whole different crime. I love it here.",
    ],
    t: ['Busy. Later.', "Can't talk. At the dump.", "Who's asking?", 'New phone. Who is this? Kidding. Busy.', "I'll call you back. I won't, but I'll say I will.", "Kind of tied up. Ask me tomorrow. Actually, don't.", 'In a meeting. Yeah, I have meetings.', 'Not now. Who told you to ask? Nobody? Good.'],
  },
  5: {
    g: [
      "Somebody left a tooth in the lost and found. Is it yours?",
      "Soup's on. It's yesterday's. It's better on day two.",
      'Nikki was in. She tipped. I\'m worried.',
      "Forty kids, one washroom. Pray for me.",
      "Dozer's crying at the under-nines again. Happy crying. I think.",
      "Fryer's down. Morale's down. If you see Murray, send Murray.",
      'A dad got thrown out of the under-sevens game. The UNDER-SEVENS.',
      'Found Kyle asleep in the penalty box. Left him. He looked peaceful.',
      "The hot chocolate machine makes soup now. Don't ask. Three bucks.",
      "Some guy's selling perogies out of a goalie bag. They're GOOD.",
      "Puck came through the canteen window. I'm keeping it. It's mine now.",
      'The ref came in for coffee. Whole room went quiet. I gave him decaf.',
    ],
  },
  6: { g: ['Yep.', "Gate's fine. I kicked it. Foot's not fine.", 'Minus 30. Nice out.', 'Fixed your mailbox. It was not broken before I fixed it.', 'Knees say snow.', 'Somebody took my ladder. It was Nikki. I have another ladder.', 'Welded a thing. Then welded the thing to my glove. Fine now.', "Wife says hi. I said I'd say it.", 'Had a sandwich. Good sandwich.', "Upgrader's hiring for nights. I told them you don't do nights.", "Truck's making a noise. I like it.", "Oiled the hinges. You won't hear them now. Neither will I. Hm."] },
  7: {
    g: [
      'Passed a grader, two deer and Kyle. In that order. Over.',
      "Found a hubcap. It's ours. It's always ours. Over.",
      'Fog on the grid road. Drove by smell. Over.',
      'Truck radio only gets one station and it\'s farm prices. Canola\'s up. Over.',
      'Is it a shortcut if you have to open a gate? Three gates? Over.',
      'Pumpjack by the correction line squeaks in time with the radio. Best song all day. Over.',
      'Got stuck. Got unstuck. Got stuck closer to home. Over.',
      'Guy waved with two fingers. Farmer. Guy waved with one. Dozer. Over.',
      "Lost a load on 50 Avenue. Half your gravel's in Alberta now. Over.",
      "Washed the truck. Then I drove the truck. I'm done washing the truck. Over.",
      'Turn left at the big rock, they said. There are two big rocks. Over.',
      'Crossed the border eleven times today. Nobody asked me anything. Feeling ignored. Over.',
    ],
  },
  // your squad teaches you how each of them gives themselves away
  hint: [
    [5, "Word of advice. Dozer never says please. If Dozer says please, run."],
    [7, "Nikki jokes about everything. When she stops, go check your breakers. Over."],
    [6, "Duke says “my friend” when he's got the knife out. Yep."],
    [5, "If the Fixer's busy, he's busy with somebody's money. Just so you know."],
  ],
  // after you robbed their trucks, after you tried to, and when new ones are on their way
  way: {
    1: ["That was three trucks of MY stuff. You have to give the bus back. It's a school bus.", "Kyle walked home. Eleven blocks. In slippers.", "You could've just asked. I would've said no. But you could've asked.", "I told Mom the trucks are at the shop. Don't tell Mom."],
    2: ['You robbed MY convoy? With a BUS? I am so mad and so impressed.', "I wrote “don't stop for school buses” on my hand.", 'Those trucks had my good sunglasses in them. Check the visor.', "Okay, new rule. I do the robbing. You do the being robbed."],
    3: ['You will find an invoice on the windshield of the bus.', 'My drivers tell me there was a bus. I have asked them to draw it.', 'I had that load insured. By you, as of this morning.', 'Three trucks, one bus. I am told it was quite a sight. Kindly pay for it.'],
  },
  waymiss: {
    1: ["You parked a bus in front of my trucks. My trucks won. TRUCKS.", "Kyle says thanks for the bus. He's living in it."],
    2: ['Beep beep! That was us. Going past you.', "Nice bus. We scratched it. You're welcome."],
    3: ['On time and in full. I do hope the children got their bus back.', 'My drivers send their regards. They did not slow down for long.'],
  },
  wayup: {
    4: ["{x}'s got three trucks coming down the main road. I know a guy with a school bus. You didn't hear it from me. Battle, top of the list.", "Heard {x}'s moving stuff through town. Three trucks, big ones. The bus is where you left it. Don't thank me. Well. Thank me a bit.", "{x}'s trucks again. Same road, different road, I don't know, it's a road. Look under Battle. Bring people."],
  },
  // things that arrive by text
  miss: {
    1: ["I called. It rang. You didn't do the next part.", 'You were supposed to pick up. That\'s how phones go.', "Phone's for talking. I'm not gonna write it all down. My thumbs are big."],
    2: ["You let it ring. I watched you let it ring.", 'Missed you! Literally. You were in the other window.', "You didn't answer, so I told your neighbour. He gasped."],
    3: ['I let it ring nine times. I respect ten.', 'You were out. Or you were in. Either way I made a note.', "I called. You'll find the price has gone up since."],
    4: ["You missed it. It was good, too. It's gone now. That's how good it was.", 'I called. I had a thing for you. I gave the thing to my cousin.', "You didn't pick up. Smart. No. Dumb. It was a good one."],
    5: ["Called you. Never mind, I handled it. With a mop.", "You didn't pick up, so I told the whole canteen. They're disappointed in you.", "Rang you. It's fine now. The nachos are out."],
    6: ['Called. Yep. Never mind.', "Rang you. Wasn't much. Fence thing.", 'Called. You were out. Then I was out.'],
    7: ['Called you. No copy. Assuming you were in a tunnel. We have no tunnels. Over.', "Tried to raise you. Got the machine. I don't like the machine. Over.", 'Called you from the grid road. One bar. I used it on you. Over.'],
  },
  hung: {
    1: ['You hung up. I was still talking. To nobody. In front of people.', "You hung up on me. I'm gonna finish that sentence at your house."],
    2: ['Did you just hang up on me? I felt that in my whole van.', 'Click? CLICK? I had a whole bit ready!'],
    3: ['We were cut off. I choose to believe we were cut off.', 'You hung up in the middle of a number. It was a good number.'],
    4: ["Okay, hang up on me. That's fine. That's what the phone's for.", "Hello? Hello. Great. Now I'm talking to myself, and I don't trust that guy."],
    5: ['Rude. I had a hot pan in my hand and everything.', 'You hung up on me. Everything you order has onions in it now.'],
    6: ['Yep. Bye then.', 'Hung up. Fair.'],
    7: ['Lost you there. Or you lost me. Over. I guess over over.', 'You were breaking up. No. You hung up. Over.'],
  },
  pay: {
    1: ["Here's your {n}. I hope you choke on it. Not really. Kind of.", "{n}. I threw it at your door. Some of it's on the roof.", "{n}. It's all coins. I did that on purpose."],
    2: ["{n}. I kissed every bill goodbye. Wash your hands.", '{n}, under your mat. Nice mat. It was mine.', '{n}. I wrote something on one of the bills. Now you have to check them all.'],
    3: ['{n}, as agreed. I\'ve enclosed a receipt and a dirty look.', '{n}. I hope it brings you exactly as much joy as it brought me.', '{n}, on time and under protest. The protest is on a separate sheet.'],
  },
  owed: { 1: ["{m}, like I said. We're square. I counted it, so maybe count it.", "{m}. All there. Kyle counted it, so it's close."], 2: ['{m}. I know! I\'m shocked too. Tell people.', "{m}. That was my candle money. You're welcome."], 3: ['{m}, in full, on the day. I do keep my word. It\'s cheaper to, most weeks.', "{m}, paid. You may throw away the note. I've kept mine."] },
  noowe: { 1: ["I don't have it. I had it. Then there was a boat.", "So. Your money. Funny story. It's not funny. I don't have it."], 2: ['About your money. What money? Who is this? New phone.', "I was going to pay you back! And then I didn't! It was so close!"], 3: ['I regret that your money has been invested. In me.', "As to the money: I've decided to remember it differently."] },
  quit: { 1: ["I'm done paying. My mom says you're a bully. She's never been wrong.", 'No more money. I bought a second loader. I want to try it on something.'], 2: ["So I'm not paying anymore. I did the math. You can't be everywhere.", "I quit paying. I'm keeping the envelopes. They're nice envelopes."], 3: ['I\'m ending our arrangement. You\'ll find the last envelope has a brick in it. It\'s a nice brick.', "I've looked over our arrangement and found a better one, in which I pay nothing."] },
  prot: { 1: ["Your money ran out and I like standing here. I'm gonna stand closer.", "New price. I ate a lot this week. You're paying for ribs now."], 2: ["Price went up! I don't know why. I'm the one who did it and I don't know why.", "I added a fee. It's called the fee. It's going great."], 3: ['A small change to our arrangement. It\'s all in the small print. The print is very small.', 'Costs are up. First mine, now yours.'] },
  kept: { 1: ["Time's up. You didn't hit me once. I kept checking.", "Truce is done. That was nice. I'm not crying. It's windy."], 2: ["Truce is over and you never cheated. Not even a little. Who ARE you?", "That's time! You were boring and perfect. Do it again?"], 3: ['Our truce ended today, unbroken. I\'ve kept the paper. I don\'t often keep the paper.', "It's run out, and you behaved. I had twenty dollars against you. Well done."] },
  gone: { 1: ['Came to your place. Changed my mind. Kyle had to pee.', "Was at your gate. Forgot why I was mad. I'll remember."], 2: ['Came by. You weren\'t scared enough. Going home.', "I rang your bell and hid in the bush for an hour. You win. I'm cold."], 3: ['We were at your gate. I\'ve decided it can wait. I\'ll charge you for the gas.', "We came by. Nobody answered. I've left a card and a small dent."] },
  pit: { 1: ["I'm at a gravel pit. There's no vault here. There's just gravel. You did that.", "There's nothing here. It's a pit. Kyle's IN the pit."], 2: ['So I\'m at the gravel pit. In the dark. With a rock. Well played.', 'Okay, that map was GOOD. I dug for an hour. I found a boot.'], 3: ['I have toured the gravel pit. Every inch. I\'ll be sending you my dry cleaning.', "Nine trucks, one pit, no vault. I'd have done the same to you. I'm furious."] },
  nohit: { 1: ["I was gonna break our deal. You were all standing there. With a THERMOS. Never mind.", "We had a plan. Then we saw your lights on. ALL of them. Plan's over."], 2: ['I came to your breaker box and Murray was sitting on it. He offered me tea. I had tea.', "You know that I know that you know. So now it's no fun. Deal's still on. Boo."], 3: ['I find my men have all called in sick. Our arrangement stands. Forget I wrote.', "I'm told you own a very bright light. Our arrangement stands."] },
  brave: { 1: ["You lost my bet. {n}. Kyle's buying a boat."], 2: ['You owe me {n} and I am SO happy about it.'], 3: ['That\'s {n} you owe me. I\'ve taken the liberty.'] },
  double: { 1: ["{n}. A bet's a bet. Kyle's off the roof now."], 2: ['{n}. Ugh. Fine. You were good.'], 3: ['{n}, and the box. I\'ve kept the scarf. It\'s a good scarf.'] },
};

// ---------- news of the town ----------
export const NEWS = {
  truce: [
    'You and {x} have a truce. Half the town has a bet on how long.',
    'You and {x} shook on it. Somebody took a picture, for evidence.',
    "Your truce with {x} is up on the rink scoreboard. Nobody clapped, but everybody read it.",
  ],
  robbed: [
    '{x} sent three trucks across town. {w} made it. Somebody had parked a school bus.',
    'Three of {x}\'s trucks left the yard. {w} got home. The school board wants to know about the bus.',
  ],
  slipped: [
    "Somebody parked a school bus in front of {x}'s trucks. The trucks won.",
    "{x}'s whole convoy got through. There is a yellow bus in the ditch with a very flat nose.",
  ],
  trucend: [
    'Your deal with {x} held to the last minute. Half the town lost money on that. You had {n} on it.',
    "You and {x} made it all the way to the end. Nobody at the rink saw that coming. The pool paid you {n}.",
    'The deal with {x} ran out and nothing blew up. You were the only one who bet on that. {n} for you.',
  ],
  broke: [
    'You broke your word to {x}. The whole town knows by supper. They call you a rat now.',
    "You had a deal with {x}. Had. It goes quiet in Timmies when you walk in. They call you a rat now.",
    "You went back on {x}. There's already a rubber rat on your mailbox. That's what they call you now.",
  ],
  fairbreak: [
    'You hit {x} first. Turns out {he} had the trucks packed already. Nobody blames you.',
    "You broke it with {x} about an hour before {he} would have. Everybody saw {his} trucks. You're fine.",
  ],
  ratgone: [
    'People have stopped calling you a rat. Somebody else did something worse.',
    "Nobody calls you a rat any more. A guy on 52 Street sold his brother's truck. He's the rat now.",
  ],
  knife1: ['Dozer called the deal off and drove at your gate. He did honk first.', "Dozer's done with the deal. He told you with the loader."],
  knife2: ['Nikki walked out on your deal. Through your basement. With a flashlight.', "Nikki's out of the deal. She left your spare key on the counter. You never gave her a spare key."],
  knife3: ['Duke found something on the back of the page. Your deal is over.', 'Duke says the deal ended at noon. He says it has always ended at noon.'],
  way: [
    '{x} is on the way to your street. You have {k} seconds.',
    "Jas saw {x}'s trucks turn onto your road. You have {k} seconds.",
    "Every dog on your street just sat up. It's {x}. You have {k} seconds.",
  ],
  wayoff: [
    '{x} drove up to your gate, looked at it for a while and went home.',
    "{x} got all the way to your street, couldn't find parking and went home.",
    "{x}'s trucks sat at your gate for a bit. Then somebody needed a bathroom, and they all went home.",
  ],
  pit: [
    '{x} sent nine trucks to a gravel pit. The gravel is fine.',
    "{x} robbed the wrong place tonight. It was a gravel pit. They took some, so it wasn't a total loss.",
  ],
  nohit: [
    '{x} was up to something, saw you were ready and went home.',
    '{x} came by, saw Murray sitting on your breaker box and kept driving.',
    "Somebody tried your gate tonight and left in a hurry. They dropped a mitt. It has {x}'s name in it.",
  ],
  dark: [
    'Somebody was in your breaker box. Your guns start the next raid dark. They left {w}.',
    'Click. Your whole yard went black. Your guns start the next raid dark. They left {w}.',
    "Somebody cut your power with your own ladder. Your guns start the next raid dark. They left {w}.",
  ],
  drain: [
    'Somebody drained your block heaters. Half your guards are on foot next time. They left {w}.',
    "None of your guards' trucks will start. Somebody unplugged every one. You have fewer guards next time. They left {w}.",
  ],
  orders: [
    'Somebody called your guards and sent them to a fire in Kitscoty. There was no fire. They left {w}.',
    "Somebody told your guards it's a long weekend. It isn't. They'll be slow next time. They left {w}.",
  ],
  thief: [
    '{n} is gone from your vault. They left {w}.',
    "Somebody was in your vault. {n} is gone, and they swept the floor. They left {w}.",
    "The vault's {n} lighter and the door's locked. From the inside. They left {w}.",
  ],
  flip: [
    '{st} changed hands overnight. There is paper for it. Duke has the paper.',
    "{st} is Duke's now. He has a page with your name at the bottom. It's a nice signature. You didn't do it.",
  ],
  leak: [
    '{x} knew exactly where your guards would be. Somebody talked.',
    "{x} came in by the one gate nobody was watching. {He} didn't even look at the other ones. Somebody talked.",
  ],
  secret: [
    'There is a new billboard by your street. It is about you, and it is true.',
    "Somebody put your secret on a billboard. They even put a light on it, for night.",
  ],
  war: [
    '{x} and {y} are at it again. Stay out of the parking lot.',
    '{x} and {y} had words at the rink. Then they had sticks.',
    "{x} and {y} aren't talking any more. They're throwing.",
  ],
  pact: [
    '{x} and {y} shook hands. Everybody in the room counted their fingers.',
    '{x} and {y} had lunch. Together. On purpose. Nobody in town slept.',
  ],
  hitx: [
    '{y} took {st} from {x}. Somebody paid for that.',
    "{st} used to be {x}'s. {y} has a lawn chair on it now.",
    '{y} took {st} from {x} overnight. {x} found out from a guy at Timmies.',
  ],
  sign: ['{x} put up a billboard: “{w}”', 'New billboard from {x}: “{w}”'],
  mole: 'One of your plans got out. Only four people knew it, and you are one of them.',
  trap: '{w}',
  job: ['Somebody slid a note under your door.', "There's a note under your wiper. It isn't a ticket.", "There's a note in your left mitt. You didn't put it there."],
  jobdone: ['Job done. {w}', 'Done, and nobody saw a thing. {w}', "That's the job done. There's an envelope in your truck. {w}"],
  joboff: ['That job is off. Nobody can do it any more, so nobody blames you.'],
  jobgone: [
    'You ran out of time on that job. Somebody else got the envelope.',
    'Too slow on that job. They got somebody\'s nephew to do it.',
    "That job's gone. There's a new note. It says “never mind”.",
  ],
  jobpart: '{w}',
  broken: ['{x} turned on you in the middle of the fight.', "{x}'s squads switched sides halfway. One of them waved sorry."],
  nowshow: ["{x}'s squads never showed up. {He} says there was a train.", "{x}'s squads never came. {He} says {his} phone died. {He} told you that by phone."],
  bossdown: [
    'You put {x} on the ground in front of everybody. Somebody in the crowd throws you {n}.',
    "{x} went down in the snow. Somebody passed a toque around for you. There's {n} in it.",
  ],
  help: ['{x} sent 2 squads to stand at your gate. Nobody asked {him} to.', "There's 2 squads at your gate and they're {x}'s. They brought their own chairs."],
  truthcame: ['It came out who got you that night. It was {x}, not {y}.', "Somebody talked at the rink. It was {x} who got you that night. {y} had nothing to do with it."],
  wrong: 'You went after {x} for something {he} never did. {He} is telling everybody.',
  friendly: [
    'Somebody left {n} and a casserole on your step. It is from {x}.',
    "{x} sent you {n}. There's a card with it. The card says “what”. It's the thought that counts.",
    "{x} dropped off {n} and a pie. Somebody ate some of the pie on the way.",
  ],
  new: 'New season. {x}, {y} and the rest say last time never happened. They remember all of it.',
};
// what they leave behind when they get into your place. It can be somebody else's, on purpose
export const CLUE = [
  '',
  ['a size 15 boot print', 'a half-eaten stick of jerky', 'a sledgehammer with a name tag', 'a thermos that says MOM', 'loader tracks, in and out'],
  ['an empty bag of ketchup chips', 'a ladder, painted black', 'a note that says “hi”', 'a cat', 'a flashlight, still warm'],
  ['a receipt, folded twice', 'a very nice pen', 'a business card with the corner cut off', 'a car wash coupon', 'a card that says “regards”'],
];

// ---------- things that happen to the whole town: name, the news, what it does ----------
export const EVENT = {
  cold: ['Minus 41', ['It is minus 41. Nothing starts. Even the crows are walking.', 'Minus 41. The only thing running in this town is noses.', "Minus 41. A guy threw his coffee in the air and it never came down."], 'Everybody has fewer guards out.'],
  oil: ['Oil price jumps', ['Oil jumped overnight. Every guy with a pumpjack bought a boat.', "Oil went up like crazy. There are nine new trucks at the rink and they're all white."], 'Your pumpjacks make double.'],
  layoff: ['Layoffs at the upgrader', ['Layoffs at the upgrader. The Timmies is full and nobody is ordering.', 'The upgrader cut a whole shift. Every garage in town is suddenly very clean.'], 'Your stores make less. Squads are cheap to hire.'],
  // real ones, when the Oilers or the Flames are playing (hockey.js). {t} is your team, {v} the other one
  game: ['Game night', ["The {t} and the {v} just dropped the puck. If you need a cop, a doctor or a guard, try the second intermission.", "The {t} are on. Every TV in town is on too, and so is every microwave.", "{t} and {v}. Somebody put the game on the big screen at the car lot. Nobody's buying a car."], 'Half the guards in town are watching.'],
  battle: ['The Battle of Alberta', ["Oilers and Flames. Weddings in this province have ended over less.", "The Battle of Alberta is on. Two guys in different jerseys are sharing one garbage can fire and not one word."], 'There is hardly a guard left on the street.'],
  playoff: ['Playoff night', ['It is game seven. If you need a cop, a doctor or a guard, try again after overtime.', 'Playoff night. You could drive off with town hall and nobody would look up.'], 'Half the guards in town are watching the game.'],
  stop: ['Check stops', ['Check stops on 44 Street and 50 Avenue. Everybody is suddenly a very good driver.', 'Check stops everywhere. One guy turned around so fast his hat is still on the road.'], 'Nobody can raid your base.'],
  blackout: ['Blackout', ['The whole town is dark. Nikki says it was squirrels.', 'Blackout. You can hear the whole town looking for the same flashlight.'], 'All guns start dark, yours too.'],
  hail: ['Hail', ['Hail the size of golf balls. Every truck in town has dimples now.', "Hail like baseballs. The car lot has nine new convertibles. They weren't convertibles this morning."], 'It dug up the buried charges. You can see every trap.'],
  border: ['Border week', ['The border markers moved again. Nobody knows which side the car wash is on.', 'The border goes through a bakery this week. You can eat one donut in two provinces.'], 'No sales tax anywhere. Your stores make half again as much.'],
  ex: ['The Ex is in town', ['The Ex is on. The smell of mini donuts has reached the upgrader.', "The Ex is on. A guy won a five-foot bear and now it's driving his truck."], 'Everybody is in a better mood.'],
  fog: ['Fog', ['Fog so thick that two guys shovelled the same driveway and never met.', "Fog. A guy walked his neighbour's dog for an hour. It was a goat."], 'Guards see you late.'],
  auction: ['Farm auction', ['Big farm auction south of town. Three tractors, one tank, no questions.', 'Farm auction out on the grid road. Somebody scratched his ear and now he owns a combine.'], 'Streets are cheap to buy and squads are cheap to hire.'],
  bingo: ['Bingo night', ["It is bingo night and the jackpot's a truck. {x}'s whole crew is there.", "Bingo night. {x}'s whole crew has ink on their fingers and nobody's watching the gate."], '{x} has hardly any guards home.'],
};

// on the day of a real game, before the puck drops: an ordinary one, and Oilers against Flames
export const SOON = [
  ["{t} and {v}, {when}. Half the guards in town will be watching.", "{when}: {t} and {v}. Half the guards in town already asked for the night off.", "{t} and {v}, {when}. If you were waiting for a good moment, that's the one."],
  ["Oilers and Flames, {when}. There won't be a guard left on the street, and there won't be a friendship left either.", "The Battle of Alberta, {when}. Hide your jersey or wear it loud. Nobody will be guarding anything."],
];

// ---------- jobs: the title, what the Fixer says (in the call and on the note) ----------
export const JOB = {
  // the title, what the Fixer says, and how one of the Bosses (or a note with no name on it) puts it. No third line: only the Fixer asks for that
  fell: ["Knock down {k} {w} on {x}'s streets", "Somebody wants {k} of {x}'s {w} gone. Don't ask why. He cried a bit when he asked.", "Knock down {k} of {x}'s {w}. I want to hear them fall from here."],
  bossup: ['Beat {x}, but leave {him} standing', "Win against {x} and don't knock {him} over. The client wants to see {his} face after.", "Beat {x} and leave {him} standing. I want to see that face after."],
  nopower: ['Win a raid without any powers', "Win one. No air strike, no first aid, no horn. It's a bet, and I'm on your side of it.", "Win one without any powers. I said you could. I said it loudly."],
  sector: ['Take a street in {w}', "Somebody's tired of the noise in {w}. Take any street there. Quietly. Ha.", "Take a street in {w}. Any street. I'm sick of the noise."],
  novault: ["Flatten {x}'s house, leave the vaults", "{x}'s house comes down, every vault stays up. My client likes those vaults. He likes them full.", "Flatten a house of {x}'s and leave the vaults. I have plans for those vaults."],
  dark: ['Win a raid with their lights out', 'Win one while their guns are dark. The client is shy.', "Win one while their lights are out. I like it when nobody sees who did it."],
  truce: ['Keep a truce for {for}', "Keep a truce going for {for}. Don't break it, don't let them break it. I've got money on you being nice."],
  friends: ['Get all three to like you', "Get Dozer, Nikki and Duke to like you. All three, same time. Nobody's ever done it. The last guy moved to Vegreville."],
  collect: ['Carry off {n} from raids', "I don't care whose it is. {n}, cash and oil together, out of somebody else's yard.", "Carry {n} out of other people's yards, cash and oil together. Not out of mine."],
  lose: ['Lose a raid to {x} on purpose', "{x}'s had a bad month. Go in, fall over, go home. You're being paid for your pride.", "Go lose to {x}. On purpose. Make it look real. I've got a bet on."],
  board: ['Put up a billboard about {x}', 'Billboard about {x}. Something short. Something mean. The client drives past it on the way to work.', "Put up a billboard about {x}. One that stings. I'll drive past it twice a day."],
  wall: ["Break {k} pieces of {x}'s wall", "{x} won't shut up about that wall. Put some holes in it. {k} holes.", "Put {k} holes in {x}'s wall. I never want to hear about that wall again."],
  full: ["Wreck all of one {x} street", "Pick a street of {x}'s and wreck everything on it. The shed too. Especially the shed.", "Take one of {x}'s streets and leave nothing standing. Not even the shed."],
  quick: ['Win a raid in under {k} seconds', "In and out in under {k} seconds. The client has a stopwatch and no patience.", "Win one in under {k} seconds. I told people you could."],
  small: ['Win a raid with {k} squads or less', "Win one with {k} squads, no more. Somebody at Timmies said it can't be done. Loudly.", "Win one with {k} squads. No more. I told people you could."],
  bossdown: ['Put {x} on the ground', "Find {x} on the street and knock {him} over. I don't need the house. I need the story.", "Put {x} on the ground. In front of people, if you can."],
  gift: ['Send {x} a gift', "Send {x} something nice. Don't say who it's from. It's a long story and there's a goat in it."],
  feud: ['Get {x} and {y} fighting', "{x} and {y} are getting along. It's bad for business. Mine. Fix it."],
  save: ['Throw {x} off {st}', "{x}'s moving in on {st}. Somebody's grandma lives there. Could be anybody's. Could be mine.", "Get {x} off {st}. That's too close to my place."],
  judas: ['Break your truce with {x}', "Hit one of {x}'s streets while you've still got a truce. It's ugly, so it pays.", "You've got a truce with {x}. Break it. I'll make it worth the looks you get."],
  nohouse: ["Win on {x}'s street, leave the house", "Win on one of {x}'s streets and don't touch the house. {x}'s cat lives in there. I like the cat.", "Win on one of {x}'s streets, but leave me the house. I've measured it for curtains."],
};
// how you do it, in plain words
export const HOW = {
  fell: 'Attack {x}. In the fight, tap a squad, then tap the {w}. You can do it over more than one fight.',
  bossup: 'Attack {x} and win one star. Then tap End battle before {he} falls.',
  nopower: 'Attack any street and win one star. Leave Plane, First aid and Horn alone.',
  sector: 'Attack a street in {w} and win two stars.',
  novault: 'Attack {x}. Tap a squad, then tap the house in the middle. End the battle when it falls.',
  dark: 'Attack any street and win one star. While you have this job, their guns always start dark.',
  truce: 'Call one of the three gang bosses and ask for a truce. Then leave that gang alone until the time is up.',
  friends: 'Two of them like you already. Win over the third one with a gift or a truce.',
  collect: 'Attack streets. All the cash and oil you carry home counts.',
  lose: 'Attack {x} with one squad. Then tap End battle before you win a star.',
  board: 'Open Billboards in your phone and pick a line about {x}.',
  wall: 'Attack {x} on a street of level 2 or more, those have walls. Tap a squad, then tap a piece of the wall.',
  full: 'Attack the easiest street {x} has and win all three stars.',
  quick: 'Pick an easy street and hold your finger down to send everyone in at once. Win one star, then tap End battle.',
  small: 'Attack an easy street with {k} squads at most and win one star.',
  bossdown: 'Attack {x}. {He} is out on the street for sure. Tap Everyone, then tap {him}.',
  gift: 'Call {x} and pick Send a gift.',
  feud: 'Call the Fixer and pick Start a fight, then blame {x}. It can take more than one call.',
  save: 'Go to the street and win two stars there.',
  judas: 'Attack {x} while the truce still holds. The town will call you a rat for it.',
  nohouse: 'Attack {x} and start with the buildings on the outside. End the battle at one star, before the house falls.',
};
export const KIND = { cannon: 'cannons', tower: 'lookout towers', coil: 'mortars', mg: 'machine gun nests', vault: 'vaults', tank: 'oil tanks', shop: 'corner stores', pump: 'pumpjacks', yard: 'camps' };
// the secrets that can end up on a billboard: what Nikki says about it, and what the sign says
export const SECRET = {
  both: ['So you took money from {x} AND {y}.', 'They took money from {x} AND {y}'],
  trailer: ["So that's where Dozer's trailer went.", "Dozer! Your trailer! It's RIGHT HERE!"],
  lose: ['So you lost to {x} on purpose.', 'They lost to {x} on purpose. Ask why'],
  pin: ["So you burned that truck and left {x}'s hat.", 'Who burned that truck? Knock right here'],
  dog: ['So you knew where Bucket was the whole time.', 'They knew where the dog was, Dozer'],
  job: ['So you did that job on {x}. For money.', 'Somebody got paid to hit {x}. Hi!'],
  tip: ['So you told everybody what {x} was planning.', 'Ask who warned {x}. Starts with “you”'],
};
// what Nikki says about the one who leaks
export const MOLE = {
  5: ['the envelope smelled like popcorn.', 'The last note was written on a canteen receipt.'],
  6: ['there was a welding rod in the envelope.', 'The last note just said “yep”.'],
  7: ['the envelope had gravel in it. GRAVEL.', 'The last note ended with “over”.'],
};
export const TRAP = { 5: "{x}'s trucks went to the rink. You only told Tanya about the rink.", 6: "{x}'s trucks went to the gate. You only told Murray about the gate.", 7: "{x}'s trucks went to the gravel pit. You only told Jas about the gravel pit." };

// ---------- billboards, 46 letters at most ----------
// what they write about you: any time, after they beat you, after you beat them, after you broke your word, after you wrote about them
export const BOARD = {
  1: {
    any: ['I hit things. You hit snooze.', 'Nice fence. I own a loader.', 'Honk if you could take them too', "My dog guards better. He's asleep.", 'Your truck needs a truck', 'Kyle could beat you. KYLE.', 'I bench your front door', 'Ribs Sunday. Not you.', 'Two provinces. Zero chances.', 'Your gate squeaks. Squeaked.', "I parked on your lawn. It's mine now."],
    won: ['Fixed your step. Broke your house.', 'Knock knock. Too late.', 'I was in your kitchen. Buy milk.', 'Came in the front. Left through the wall.', 'Your couch is comfy. Was.', 'Kyle did that. Let that sink in.'],
    lost: ['It was icy.', "Doesn't count. Kyle was driving.", 'Fine. Best of nine.', 'I slipped. On purpose.', 'You hit like my mom. She hits hard.', 'That was practice. I hate practice.'],
    rat: ['Shook my hand. Count your fingers.', 'A handshake is a handshake. Ask Mom.', 'Do not lend this person a shovel', 'Lies like a rug. A bad rug.', 'Truce breaker. I had CAKE.'],
    back: ['I can read, you know.', "My mom liked yours. I didn't.", 'Good sign. Bad idea.', 'Cute. I brought a bigger sign.', 'Who taught you spelling? They did great.'],
  },
  2: {
    any: ['You left the porch light on. I fixed it.', "Your wifi password is “password1”", "I've seen your fuse box. Yikes.", 'Sleep tight. I have the spare key.', 'Nice curtains. From the inside.', 'Somebody here sings in the shower', 'Your alarm code is your birthday. Aw.', 'I rang your bell. You waved at a cat.', 'Missing one sock? That was me.', 'Your guard dog and I do lunch', 'Best view in town: your roof'],
    won: ['Lights out at nine. I insist.', 'Your vault says hi. From my van.', 'Was that your alarm? It was cute.', "I left your fridge open. You're welcome.", "Knock knock. Who's there? Not your vault.", 'Robbed in four minutes, snack included'],
    lost: ['I let you. It was your birthday.', 'Enjoy it. I changed the locks.', 'Ten out of ten. Would get robbed again.', 'You won. Check your pockets.', "I wasn't even trying. I was knitting.", 'Keep it. The basement floods.'],
    rat: ['Broke a truce. Stole my idea.', 'Trust me. Not them. Weird, hey?', 'Even I wait till Thursday', "That's MY move. Get your own.", 'Two faces. I like the other one better.'],
    back: ['Cute sign. Shame about the bulb.', 'I read it in the dark. Your dark.', 'Hot tip: check behind this sign', 'I fixed your sign. Look closer.', 'You got my good side. Both are good.'],
  },
  3: {
    any: ['This lot available soon. Ask for Duke.', 'Your fort: a lovely rental', 'Priced to sell. So are they.', "I sold them that wall. It's drywall.", 'Some people build. I own the land.', "Fine print: you're standing on it", "Smile. You're standing on an investment.", 'Do not feed the tenants', 'I knew this street when it was worth more', 'Ask me about your mortgage', 'Your neighbours have already called me'],
    won: ['Under new management, briefly', 'Thank you for your contribution', 'Everything went. Even the rugs.', 'No refunds. Please rate your visit.', 'Vault for sale. One owner. Slightly open.', 'Your loss has been rounded up'],
    lost: ['A small setback. Priced accordingly.', 'I was going to sell it anyway', "You'll find I kept the keys", "Fine. I'm raising the rent out of spite.", "I'd call it a loan", 'The roof leaks. Do enjoy.'],
    rat: ['Their word: 100% off. Final sale.', 'Signed in pencil, as it turns out', 'Get it in writing. Then get it again.', 'We had paper. PAPER.', 'Trust this person? Pay cash.'],
    back: ['I own this billboard too', "Your ad here. Mine's next week.", 'Sign courtesy of my rent money', 'Your sign is on my land. So are you.', 'Nice letters. I own the alphabet, too.'],
  },
  // what you can write about them
  me: {
    1: [
      'Dozer shovels for his mom. Sweet.',
      'Lost: one loader driver. No reward.',
      'Dozer: knocks first, then forgets why',
      'Kyle runs it. Dozer drives.',
      'Free hot tub. Ask about the street.',
      'Dozer lost to me and a snowbank',
      'He lifts trucks. Reading is harder.',
      'Bucket is the brains of the outfit',
      'Hit first. Explain later. Lose twice.',
      "Dozer's under-nines could take him",
      'Built like a fridge. Runs like one.',
      "Wanted: bigger hat for Dozer's head",
      'Outran Dozer? Honk. So, everybody.',
      'Dozer counts to four. Then he guesses.',
      'Dozer parks like he thinks',
      'Big truck. Small ladder to get in.',
      'He brought a loader to a snowball fight',
      'Dozer asked Kyle for directions. Home.',
    ],
    2: [
      'Nikki cut my power. I saved on the bill.',
      'Smile. Nikki already has a picture.',
      'Nikki Frost: melts by April',
      "Lights on, nobody home: Nikki's plan",
      "She knows your password. Mine's longer.",
      'Nikki Frost. More of a light dusting.',
      'Found: one ladder, one van, no plan',
      'Keep your lights on. It annoys her.',
      'Nikki lost. In the dark. In HER dark.',
      'I own a flashlight. Checkmate, Nikki.',
      "She'd trade you for chips. She has.",
      'Pinky swears void in both provinces',
      "Nikki's van is not a personality",
      'For a good scare, call literally anyone',
      'Nikki broke into the wrong house. Twice.',
      'That van is not invisible, Nikki',
      'Steals chips. Leaves crumbs. Every time.',
      'Boo. See, Nikki? Anybody can do it.',
    ],
    3: [
      'Duke Borden: buy one lie, get one free',
      'Duke sold this sign twice',
      "Nice hat. What's it hiding, Duke?",
      "Duke's handshake comes with a bill",
      'Read the back. Then read his back.',
      'Everything has a price. His was $9.',
      'Duke: all hat, all fine print',
      "He'd sell the border to both sides",
      "For sale: Duke's word. Never used.",
      "Duke lost. He'd like a receipt.",
      'Do not buy a used street from this man',
      'He waves with one hand. Check the other.',
      'The rent is too high. So is the hat.',
      'Duke bought a tarp. For tank money.',
      'Duke charges his cat rent',
      "Ask Duke for the time. He'll invoice you.",
      "Duke's smile is also rented",
      'His wallet has a lock. Mine has money.',
    ],
  },
};
export const ROAST = {
  // what you get back when your sign goes up
  1: [
    'Dozer drove past it. Then he backed up. Then he drove past it again, slower. He reads with his lips.',
    'Dozer stood in front of it with his hands on his hips. Then he phoned his mom and read it to her.',
    "Kyle read it out loud. Kyle laughed. Kyle's walking home.",
  ],
  2: [
    'Nikki took a picture of it, and a picture of you taking a picture of it.',
    "Nikki's been by with a marker. She fixed the spelling. There was nothing wrong with the spelling.",
    'Nikki had her lunch under it. She waved at every car.',
  ],
  3: [
    'Duke has read it. He sent a man to measure it. He sent another man to measure you.',
    'Duke asked what the billboard costs. Then he asked what you cost.',
    'Duke read it twice. Then he wrote down a number and underlined it.',
  ],
};

// ---------- what gets shouted in a fight ----------
export const TAUNT = {
  1: {
    start: ["That's my lawn.", 'Okay. Who wants to go first?', 'Kyle, hold my coffee.', 'You came in the FRONT?', 'Boots off. Just kidding. Run.', 'Good. I was bored.', 'You parked on my HOSE.', 'Kyle! Company! Put a shirt on!', 'I just MOWED that.', 'Ring the bell next time.'],
    mad: ["I've been waiting all day for this.", 'I told Mom about you.', 'You. YOU. Okay.', "No talking. Talking's over.", 'I saved you a spot. In the ditch.'],
    nice: ["Aw, man. I liked you.", 'Is this about the trailer?', "I'm gonna go easy. No I'm not.", 'We just had you over for ribs!'],
    rat: ['We SHOOK on it!', 'You gave me your WORD!', 'I told people you were GOOD!', 'I was gonna name a DOG after you!'],
    half: ['Not the shed!', 'Okay. Ow.', 'Who let them in? KYLE.', 'That was holding up the other thing!', 'I BUILT that! Badly! But I built it!', 'Kyle! Stop helping!', "That's fine. I never liked that wall.", "Who's winning? Is it me?", 'Somebody hold that door. That WAS a door.'],
    house: ['My house? My HOUSE?', "Mom's pictures are in there!", 'That roof was NEW.', 'I still owe money on that porch!', 'There are ribs in that oven!'],
    boss: ["Fine. I'll do it myself.", 'Move. I got this.', "Hi. It's me.", 'Big guy coming through.', 'My turn. No bats. Okay, one bat.'],
    win: ["Good one. I'm gonna lie down.", 'I was tired.', "Don't tell Mom.", 'Keep the shed. You earned the shed.', "My back's out. It's been out since May.", 'You got lucky. Like five times.', "I let you. Ask Kyle. Don't ask Kyle."],
    lose: ["That's it? Go home. Drink water.", "Nice try. Truck's that way.", 'You forgot a guy. Two guys.', 'I put my good boots on for THAT?', 'Come back with more guys. And lunch.', "I didn't even finish my coffee. Kyle did."],
    way: {
      start: ["That's not a bus stop. I know ALL the bus stops.", 'Nobody said there was a bus! KYLE!', 'Why is there a bus? Honk at it. HONK.', "It's a school bus! Everybody stop! It's the LAW!"],
      bus: ['PUSH! Kyle, get out and push!', "It's MOVING! I am so strong!"],
      past: ['Go AROUND! Okay. He went around.', 'Left! LEFT! Other left!'],
      away: ["One got through! Kyle drove it! KYLE!", "That one's home for supper!"],
      win: ["Mom's good casserole dish was in there.", 'I still owe money on those trucks.', 'You can keep the bus. I hate the bus.'],
      lose: ['You brought a BUS to a TRUCK fight!', "Trucks beat bus. Everybody knows that."],
    },
    dark: ['Who turned the lights off? KYLE?', "I can't see. Doesn't matter. Swinging.", 'Ow. That was my own truck.', 'Say something so I know where you are.'],
    defend: ["Knock knock!", '{code}! Kyle, this is it. I think this is it.', "I typed {code} in the GPS. It said turn back. Ha!", 'I brought the loader!', 'Nice fence. Was.', "I'll be quick. I'm double-parked.", "Where's the vault? Just point.", 'Kyle, get the door. Get ALL the doors.'],
    beat: ["I'll fix that step. Later.", 'Good fence. Bad everything else.', "Tell Murray it wasn't the gate.", 'You had leftovers. HAD.', 'I wiped my feet. On the couch.'],
  },
  2: {
    start: ['Oh good, company.', 'I saw you park.', "Smile. You're on camera four.", 'Wipe your feet.', "You're early. I'm in my robe.", 'Ooh, you wore the loud boots.', 'I had plans tonight. They were this.', "The doorbell works, you know. It's a trap.", 'You left your lights on. I got it for you.'],
    mad: ['I was hoping it would be you.', 'I have been SO good. Not today.', 'You should have kept the porch light.', 'I wrote your name on a rock.', 'No jokes tonight. See? Scary.'],
    nice: ['Is this how you show you care?', "I'll miss you. I won't miss.", 'We were doing so WELL!', "I was JUST telling people you're nice."],
    rat: ['We pinky SWORE!', 'You cheated before I cheated!', 'That was supposed to be MY twist!', 'I bought us matching flashlights!'],
    half: ['Rude. That was vintage.', 'Okay, that one I felt.', "I'm saving this video.", "That's coming out of your vault.", 'Not the speakers! Those were yours!', 'Okay, who taught you THAT?', "I wasn't using that. Hey! I was using THAT.", 'Somebody count the ladders.'],
    house: ['My chips are in there!', "You'll pay for that window. In candles.", 'Not the good closet!', 'There was a secret door there. WAS.', "That's where I keep everybody's stuff!"],
    boss: ["Hi! It's the girl with the ladder.", "Fine. I'll come down.", 'Hold my flashlight.', "I wasn't hiding. I was lurking.", 'Me? Again? You must really like me.'],
    win: ['I let you. Happy birthday.', 'Enjoy it. I kept the keys.', "Well. That's going in the notebook.", 'Keep it. The basement floods.', 'Good one! I have your hubcaps.', 'You win. Check your pockets.'],
    lose: ['Aw. Drive safe!', 'Same time tomorrow?', "You left a glove. It's mine now.", 'That was adorable. Do it again.', 'Need a ride home? I have your truck.', "I didn't even put my chips down."],
    way: {
      start: ['A school bus? I skipped school.', "Ooh, a roadblock. Who's the birthday girl?", 'That bus was not there this morning. I check.', 'Is this a robbery? I LOVE robberies. Wait.'],
      bus: ["Push, ladies! It's just a big lunch box!", 'Beep beep. We are leaving.'],
      past: ['Scooch. Scooch. And we are through!', "I can fit through anything. Ask your basement window."],
      away: ["Bye! I'll send a postcard!", "One's home free! I'm calling that a win!"],
      win: ['Those trucks were borrowed. From you, I think.', 'I had that truck for ONE day.', 'Fine. But I want the bus.'],
      lose: ['Thanks for the wave!', 'You robbed the AIR. Nice air, though.'],
    },
    dark: ["Hey! That's MY move!", 'Lights out? I INVENTED lights out.', "Joke's on you. I LIVE like this.", 'Nobody step on the cat. Any of the cats.'],
    beat: ['Love what you had here.', "I'll lock up. Ha! With what?", 'Same time next week? Leave the key.', "I took the remote. You'll notice at nine.", 'Lovely visit. The host was very slow.'],
    defend: ['Is anybody home? I hope so!', '{code}. I wrote it on my hand.', "{code}! It's cuter than the picture.", 'I like what you did with the gate.', 'Nobody move. Except the vault.', "Don't get up. I know where it is.", 'Surprise! Well. For you.', "I'd say sorry, but I've been planning this."],
  },
  3: {
    start: ["Good evening. You're on my property.", "I'd hoped to do this by mail.", 'Do come in. Everyone will be charged.', 'You might have called ahead.', 'I see you brought the whole family.', "There's a fee for parking there.", 'Ah. I had you down for Thursday.', "Mind the step. You'll be paying for it.", 'Visiting hours are over.'],
    mad: ["I've set the evening aside for you.", 'Your account is overdue.', "I've been looking forward to your bill.", 'I stopped being reasonable at six.', "I've crossed you off. In pen."],
    nice: ['This will cost you a good friend.', 'I had you down for Christmas dinner.', "I'm not angry. I'm taking notes.", "I'd just recommended you to people."],
    rat: ['We have a SIGNED piece of paper.', 'Page one, line one. Your word.', 'I had that paper FRAMED.', "You've broken a contract. With a truck."],
    half: ["I'm keeping a list of that.", 'That was rented.', "You'll be getting a letter.", 'I paid cash for that.', 'Do you know what a window costs? You will.', 'That was an antique. A cheap one, but still.', "I'm told that wall was important.", 'Careful. That one has feelings. And a price.'],
    house: ['That house is older than both of us.', 'Mind the piano!', 'Not the study. NOT the study.', 'The good china is in there.', 'That was a very old window.'],
    boss: ['I dislike doing this in person.', 'My hat, please.', 'Gentlemen. Allow me.', 'I have a bad knee and a good memory.', 'Very well. Hold the umbrella.'],
    win: ["Well played. I'll be raising the rent.", "I'd like a receipt.", 'Enjoy it. It leaks.', 'Take it. The taxes on it are terrible.', 'I was going to sell it to you anyway.', "Congratulations. I'll see you at the auction."],
    lose: ['Thank you for your visit.', 'The exit is also a door.', "You've lost your deposit, I'm afraid.", "We'll mail you your boots.", 'Do try again. I charge by the visit.', "I didn't have to stand up."],
    way: {
      start: ['Somebody has parked very badly.', "There is a bus on my road. I'd like it gone.", 'We have a schedule. You are not on it.', 'I do hope that bus is insured.'],
      bus: ['Push, gentlemen. From the knees.', 'There. That was not so hard.'],
      past: ['Drive on. Mind the mirrors.', 'We go round. One always goes round.'],
      away: ['One has arrived. Early, I might add.', "That one was the good one."],
      win: ["You've signed for it now.", "That was a delivery. It wasn't for you.", "I'll have the bill sent to your bus."],
      lose: ['On time, as ever.', 'Do return the bus. Children need it.'],
    },
    dark: ['I PAY that power bill.', 'Somebody fetch a candle. A cheap one.', 'I can count in the dark, you know.', "Whoever did that owes me a fuse."],
    beat: ["I'll see myself out. With this.", 'A pleasure doing business in your house.', "You'll find a receipt where the vault was.", "I've left the lights on. You'll get the bill.", 'You should lock that. What is left of it.'],
    defend: ["I'm here about the property.", '{code}. A pleasant little corner of my town.', "I've had my mail sent to {code}. As of tonight.", 'Lovely place. I\'ll take it.', 'We can do this the quick way.', "Don't mind us. We're measuring.", "I've brought the papers and some large men.", "Please don't get up. Really. Don't."],
  },
  // somebody fighting beside you: when they mean it, when they don't, and when they turn. 0 = people the Fixer sent, he is on the phone about it
  ally: {
    0: ['Those are my guys. Most of those are my guys.', "They're cheap. Stand near them anyway.", "Don't ask their names. They won't know.", "My cousin's in charge. Don't tell him."],
    1: ["I'm on the left. If it's on the left, it's mine.", "I'm here! I'm late! I'm here!", 'Where do you want the loader?', 'That house? Okay. THAT house.'],
    2: ['Ready? Last one in buys chips.', 'Ooh, we match. Did you plan that?', 'I brought ladders. You bring the noise.', 'If we win, I get the speakers.'],
    3: ['My squads are on your right. I counted them.', 'After this, a light supper.', "We'll take the side with the vault.", "I've told them to wipe their feet."],
    5: ['Hockey moms, on me. ELBOWS UP.', 'We have forty minutes. Pickup is at five.', 'Ladies! Skates off, gloves on!'],
    6: ['Yep.', 'Brought the big hammer.', "I'm ready. My knees aren't. I am."],
    7: ['On your six. Or your seven. Close behind. Over.', "Rolling in hot. Heater's stuck on. Over.", 'I see the gate. I see two gates. Going left. Over.'],
  },
  shaky: {
    1: ['You go ahead. Please.', "I'll stay by the truck. It's running."],
    2: ['After you.', 'No no, you first. I insist.'],
    3: ["Go on, my friend. We're right behind you.", "We'll wait here until we see how it goes."],
  },
  turn: {
    1: ["I changed my mind. I'm sorry. I'm not that sorry.", "New plan! You're not in it!"],
    2: ['Okay so, plot twist.', "This is the part I didn't tell you about."],
    3: ["I've had a better offer. It came in just now.", "Turn to page four, my friend. I'll wait."],
  },
  // when something is going on in town, anybody can say these
  ev: {
    cold: ["It's minus 41. Why are you like this?", 'My eyelashes froze shut. Hit me later.', 'Nothing starts. Not even my guards.'],
    game: ['You came during the GAME?', "I have money on this one. Make it quick.", 'Somebody tell me the score. Anybody.'],
    playoff: ['You came during the GAME?', "It's two-two! It's TWO-TWO!", 'Fine. But somebody tell me the score.'],
    fog: ["Who's there? No, really. Who's there?", "I can hear you. I can't see my own feet."],
    hail: ["Mind the hail. I can't pay for another roof.", 'The hail was here first. Get in line.'],
    bingo: ['Half my people are at bingo. Be nice.', 'We were ONE number away.'],
    ex: ['You skipped the Ex for THIS?', 'I still have a mini donut in my mouth.'],
    border: ['Which side are you on? Which side am I on?', 'You need a different permit on that side.'],
    oil: ['Oil doubled and you want my SHED?'],
    layoff: ["You're hitting me on a day like THIS?"],
  },
  board: ['I saw the sign. I can read signs.', "The sign's coming down. So are you.", 'My mother read that sign.'],
};
// the one line before you start: what you are walking into
export const WARN = {
  truce: 'You have a truce with {x}. Hit this street and the whole town calls you a rat.',
  prot: '{x} pays you to stay away. Hit this street and the whole town calls you a rat.',
  way: 'You gave {x} your word. Rob {his} trucks and the whole town calls you a rat.',
  sold: 'You sold this street to {x}. Taking it back makes you a rat.',
  shaky: '{x} said yes very fast. Maybe too fast.',
  boss: '{x} is here in person, and in a mood.',
  ready: '{x} knows you are coming.',
  game: "The game is on. Half of {x}'s guards are in front of a TV.",
};
// what the town calls you, and what it gets you
export const REP = {
  rat: ['Rat', 'Most people will not deal with you.'],
  loyal: ['Good as your word', 'People say yes faster and break deals less.'],
  ruthless: ['Bad news', 'Scared people pay more and guard worse.'],
  sneaky: ['Nobody sees you', 'Dirty tricks are cheaper and work longer.'],
  none: ['New in town', 'Nobody has made up their mind about you yet.'],
};

// ---------- in plain words: what a call is about, under what they say (OURS: Sawyer could not tell what a call was for) ----------
const TIPPED = '{x} may be about to break your truce. You find out now, not after.',
  JOBBED = 'A secret job for money and favours. You have {for} to do it.';
export const PLAIN = {
  hello: 'The Fixer helps you for a price. Pick a style to start with. Each one gives you something.',
  hello2: 'The Fixer helps you for a price. Pick a style to start with. Each one gives you something.',
  guide: 'He can show you how the game works, step by step.',
  busy: 'Another gang is paying the Fixer right now, and he will not say which one.',
  tip: TIPPED,
  tanya_tip: TIPPED,
  murray_tip: TIPPED,
  jas_tip: TIPPED,
  bylaw: 'A town inspector says your wall is too tall. Get rid of him.',
  frame: '{x} blames {y} for something {y} didn’t do. You decide what {x} hears.',
  truth: 'It was {x} who switched your guns off that night, not {y}.',
  fix1: 'The Fixer also works for {x}, so {x} hears things about you.',
  miss4: 'You missed three calls. He wants to know why.',
  rich4: 'Your vault is nearly full, and the gangs have noticed.',
  stash: 'The money you buried is still there. Dig it up, or wait for more.',
  raffle: 'All three gangs are at the same raffle tonight.',
  sneaky: 'Your last trick worked and nobody knows it was you. He offers another one for free.',
  trail1: 'He offers you a stolen trailer full of pump parts for {n}.',
  trail3: 'Dozer can see that his stolen trailer is in your yard.',
  job4: JOBBED,
  job1: JOBBED,
  job2: JOBBED,
  job3: JOBBED,
  twist: 'The job you did was really for {y}, and there is a video of it.',
  peace1: 'He offers a truce: no raids between you two for {for}.',
  peace2: 'She offers a truce: no raids between you two for {for}.',
  peace3: 'He offers a truce: no raids between you two for {for}.',
  gang1: 'He wants you to attack {x}, and sends {k} squads to help.',
  gang2: 'She wants you to attack {x}, and sends {k} squads to help.',
  gang3: 'He wants you to attack {x}, and sends {k} squads to help.',
  toll: 'He wants {n} from you for driving down his street.',
  brawl: 'A bet on a fist fight, his guy against yours, for {n}.',
  furnace: 'He needs Murray, your welder, to fix his mom’s furnace.',
  took1: 'You took {st} from him, and he wants to talk about it.',
  took2: 'You took {st} from her, and she wants to talk about it.',
  took3: 'You took {st} from him. He wants {n} for plowing it.',
  flat1: 'You wrecked his whole street in your last attack.',
  flat2: 'You wrecked her whole street in your last attack.',
  flat3: 'You wrecked his whole street, and he sends you a bill for {n}.',
  lost1: 'You lost your attack on him, and he is making fun of it.',
  lost2: 'You lost your attack on her. She can tell you why.',
  lost3: 'You lost your attack on him. He kept what your people left behind.',
  won1: 'He broke into your base and won.',
  won2: 'She broke into your base after your guns went quiet.',
  won3: 'He broke into your base and took money.',
  held1: 'He attacked your base and lost.',
  held2: 'She attacked your base and lost. Now she wants to buy a gun off you.',
  held3: 'He attacked your base and lost. He wants nobody to hear about it.',
  rat1: 'You had a deal with him and broke it. He is furious.',
  rat2: 'You had a deal with her and broke it first.',
  rat3: 'You had a deal with him and broke it.',
  sign1: 'He wants your billboard about him taken down.',
  sign2: 'She saw your billboard about her, and she put up one of her own.',
  sign3: 'He bought the billboard you put up about him, and wants {n} in rent.',
  side1: 'He saw you fight beside {x} and doesn’t like it.',
  side2: 'She saw you fight beside {x} and doesn’t like it.',
  side3: 'He heard you fight beside {x} and doesn’t like it.',
  feud1: 'He and {x} are falling out. You have to pick a side.',
  feud2: 'She and {x} are falling out. You have to pick a side.',
  feud3: 'He and {x} are falling out. You have to pick a side.',
  doubt1: 'You broke your word to {x}. He wonders if he is next.',
  doubt2: 'You broke your word to {x}. She wonders if she is next.',
  doubt3: 'You broke your word to {x}. He wonders if he is next.',
  beg1: 'He is nearly out of streets and wants to borrow {n}.',
  beg2: 'She is nearly out of streets and wants to borrow {n}.',
  beg3: 'He is nearly out of streets and wants to borrow {n}.',
  peewee: 'He wants {n} for his kids’ hockey team.',
  kyle: 'He offers you one of his people for your next raid.',
  loader: 'His loader is stuck, and he needs help without Nikki hearing.',
  trail2: 'He is looking for the trailer you bought. It was his.',
  dog1: 'His dog is missing, and he thinks it might be you.',
  dog3: 'His dog is back, and he asks you who had him.',
  poker1: 'He invites you to a card game. It costs {n} to sit down.',
  poker2: 'He owes you {n} from the card game and can’t pay.',
  cut1: 'He ends your truce and comes to attack you in a few minutes.',
  cut2: 'She ended your truce, and she is already inside your base.',
  cut3: 'Somebody paid him more to end the deal you two have.',
  friend1: '{x} is about to attack you, and Dozer came to help.',
  friend2: '{x} paid her to switch your guns off. She tells you first.',
  friend3: '{x} tried to buy the plans of your base. He sold {him} fake ones.',
  hate1: 'He hates you and wants to attack. Calm him down, or dare him.',
  hate2: 'She hates you. Calm her down, or point her at somebody else.',
  hate3: 'He hates you and wants you out of town.',
  miss1: 'You missed his calls. He wants to know why.',
  miss2: 'You missed her calls. She still has an offer.',
  miss3: 'You missed his calls. He wants to know why.',
  couch: 'She wants to hear something about {x}.',
  dare1: 'She bets {n} that you can’t win a raid without your powers.',
  dare2: 'You won her bet. She offers a second one.',
  lights: 'She is about to switch off {x}’s guns for fun. You could use that.',
  driver: 'One of her people wants to join you. He could be a spy.',
  driver2: 'The driver you took from Nikki is spying on you for her.',
  heist: 'She wants to rob a truck with you and split {n}.',
  secret2: 'She knows something you did, and wants {n} to keep it quiet.',
  rich2: 'Your vault is nearly full, and she is tempted to rob you.',
  mole1: 'One of your own three friends is selling her your plans.',
  dog2: 'She has Dozer’s missing dog.',
  poker3: 'She bought your card debt from Dozer. You owe her {n} now.',
  fear2: 'She is scared of you, and pays you {n} to leave her alone.',
  loan1: 'He lends you {n} now. You pay back {m} within {for}.',
  loan2: 'Your loan is due. You owe him {m} within {half}.',
  loan3: 'You didn’t pay your loan, so his people are here to collect.',
  buyst: 'He wants to buy {st} from you for {n}.',
  sellst: 'He sells you {st} for {n}, but it belongs to {x}.',
  wed1: 'He invites you to a wedding. All his guards will be there too.',
  wed2: 'Duke’s guards are at the wedding, so his streets are almost empty.',
  wed3: 'The bride got your gift, and he calls to say thanks.',
  wed4: 'You attacked him during his daughter’s wedding.',
  print: 'He is looking for a way out of your truce.',
  auction: 'An old army truck is for sale. Bid with him, or against him.',
  judas3: 'He pays you {n} to break your truce with {x}.',
  rich3: 'Your vault is nearly full. He rents you a safe for {m}.',
  tanya_rink: 'The ice machine at her rink is broken, and she needs {n}.',
  tanya_push: '{x}’s people are trying to take {st} from you.',
  tanya_tab: 'Murray owes her {n} for food. She asks you to pay it.',
  murray_weld: 'He can make your gate stronger tonight.',
  murray_hands: 'Forty people just lost their job. They would fight for you for {n}.',
  jas_truck: 'Jas is behind a lost {x} truck, and its back door is open.',
  jas_ditch: 'Jas is stuck in the ditch and needs help.',
  mole2: 'One of your three friends sells your plans. Pick who has to go.',
  mole3: 'You found the leak. {x} paid for your plans.',
  mole4: 'You blamed the wrong friend.',
  ev_cold: 'It is so cold that nobody’s trucks start, not even {x}’s.',
  ev_playoff: '{x}’s guards are at the rink, watching game seven.',
  ev_game: '{x}’s guards are at the rink, watching the hockey game.',
  ev_dark: 'The whole town lost its power. She says it was not her.',
  ev_stop: 'The police are holding {x}’s crew at a check stop.',
  ev_oil: 'Oil is worth more today. He wants to buy {b} of yours.',
  ev_hail: 'Hail dug up the traps {x} had hidden.',
  ev_ex: 'The fair is in town. Win money, or make a friend.',
  ev_border: 'Your street is on the side without sales tax today.',
};
// how they feel about you, and what that does: from this number up
export const TRUST = [
  [55, '{He} says yes to most things, and keeps {his} word more often.'],
  [20, '{He} says yes more often now. Keep it up.'],
  [-15, '{He} could go either way. Gifts, truces and kept promises win {him} over.'],
  [-40, '{He} says no more often, and breaks a deal sooner.'],
  [-999, 'Most deals with {him} fail now. Say sorry when you call {him}.'],
];
export const TRUST_FIXER = [
  [55, 'He does what he can for you. Mostly.'],
  [15, 'He helps you, as long as you pay him in favours or money.'],
  [-999, 'He helps whoever pays him. A gift makes you his favourite again.'],
];
export const TRUST_MATE = [
  [55, 'Comes along almost every time you ask.'],
  [25, 'Comes along most times you ask.'],
  [-999, 'Often says no when you ask for help. Buy lunch to fix that.'],
];
// ---------- what a gain or a cost means for you. The first line that fits the words; $1 is what the brackets caught, {he} {him} {his} are about that gang ----------
export const MEANS = [
  [/^\+\$/, 'You have {cash} now.'],
  [/^\+[\d,]+ oil/, 'You have {oil} oil now.'],
  [/^\$[\d,]+ paid/, 'You have {cash} left.'],
  [/^[\d,]+ oil gone/, 'You have {oil} oil left.'],
  [/^Buried, not gone/, 'The Fixer calls when you can dig it up again.'],
  [/^\$[\d,]+ gone for good/, 'Somebody found it first.'],
  [/^\$[\d,]+ back in/, 'Call him before that and pay it back, or he comes to get it.'],
  [/^\$[\d,]+ every/, 'The money comes by itself, for as long as the deal holds.'],
  [/^\$[\d,]+ the day you hit (\w+)/, 'Attack $1 to earn it. You had a truce, so the town will call you a rat.'],
  [/^He owes you/, 'He pays you back later. He doesn’t like to owe people.'],
  [/^You owe him/, 'You will hear about it.'],
  [/^Your stores make double/, 'Collect from them more often until then.'],
  [/^\+\d+ favour/, 'You have {fav}. Spend them on tricks when you call the Fixer.'],
  [/^\d+ favours? used/, 'You have {fav} left. Jobs earn you more.'],
  [/^Truce with (\w+)/, 'No raids between you two until then. Attack {him} first and the whole town calls you a rat.'],
  [/^The deal with (\w+) goes on/, 'You two still leave each other alone.'],
  [/^(\w+) leaves you alone/, 'For as long as you keep paying {him}.'],
  [/^(\w+) stays away/, '{He} doesn’t attack your base until then.'],
  [/^Nobody raids you/, 'No gang attacks your base until then.'],
  [/extra squads? /, 'They join by themselves when you attack. You don’t have to do anything.'],
  [/^\d (\w+) squads against (\w+)/, 'They join by themselves the next time you attack a $2 street. If {he} keeps {his} word.'],
  [/^\d (\w+) squads at your gate/, 'They help you hold your base the next time somebody attacks.'],
  [/^\d (\w+) squads next raid/, 'They join by themselves the next time you attack. If {he} keeps {his} word.'],
  [/guns dark for/, 'When you attack, none of the guns there shoot at first.'],
  [/you see every trap/, 'When you attack, the hidden traps show on the ground.'],
  [/half the guards|fewer guards/, 'When you attack, fewer people defend the street.'],
  [/guards sleep/, 'When you attack, the guards start late.'],
  [/the Boss is away/, 'When you attack, the strongest defender isn’t there.'],
  [/switched off/, 'When you attack, those guns don’t shoot.'],
  [/^Guns and guards ready/, 'Nobody can switch your guns off until then, and your guards are stronger.'],
  [/^Your guards are ready|^A few more guards|^They walk into/, 'Your base is harder to beat the next time somebody attacks.'],
  [/^(\w+) has more guards|^(Duke) is ready for you/, 'The next street you attack there is harder to take.'],
  [/^(\w+) will be there in person/, 'The gang boss fights too the next time you attack a $1 street.'],
  [/^Your own guns start dark|^One of your guns is off/, 'Your base is easier to beat the next time somebody attacks.'],
  [/^They call you a rat/, 'You broke your word. Until then everybody says no to you more often.'],
  [/^Nobody calls you a rat/, 'Everybody makes deals with you again.'],
  [/^(\w+) gets /, 'The street and the money it makes aren’t yours any more.'],
  [/ is yours$/, 'The street pays you every hour from now on.'],
  [/ is safe$/, 'You keep the street and the money it makes.'],
  [/^(\w+) looks in the wrong place/, 'If {he} plans something against you, it goes wrong.'],
  [/^(\w+) and (\w+) are fighting/, 'They take streets from each other now, not only from you.'],
  [/^(\w+) and (\w+) get along/, 'They leave each other alone more often.'],
  [/^Somebody goes after (\w+)/, '{He} loses streets to another gang soon.'],
  [/^Beat (him|her) next time for/, 'Win your next attack there and the money is yours.'],
  [/^Win one without powers/, 'Attack any street and don’t use your powers in the fight.'],
  [/^The note is in your jobs/, 'Read it under Jobs on this phone, then take it or burn it.'],
  [/^You have a secret job/, 'What to do is under Jobs on this phone.'],
  [/^He also works for (\w+)/, 'He may tell $1 what you are up to.'],
  [/^The Fixer works for you/, 'He stops telling the gangs about you.'],
  [/^Fewer calls/, 'The phone stays quiet.'],
  [/^Nobody thinks you are worth|^She thinks your vault|^Nobody knows where your vault/, 'A full vault makes the gangs want to rob you. That just got better.'],
  [/^You kept a key/, 'Attack that street and its guns start dark, with fewer guards.'],
  [/^It was (\w+)/, 'Now you know who did it.'],
  [/^Your plans are safe/, 'Nobody on your side talks to the gangs any more.'],
  [/^Tanya is counting on you/, 'The street is under attack. Go and help.'],
  [/^The whole town knows/, 'Everybody heard what you did.'],
  [/^Your deal with (\w+) is off/, '{He} comes to your base, and you can attack {him} back.'],
  [/^The whole town can read/, 'People talk about it. They love it or they hate it.'],
];
