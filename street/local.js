// The same story in another town. Streets, plants and inside jokes that only fit Lloyd get a local version here; everything else is in plot-words.js.
import * as W from './plot-words.js';
import { BONUS } from './compound.js';
import { id } from './towns.js';
const SWAP = {
  fortmac: [
    ['Check stops on 44 Street and 50 Avenue', 'Check stops at both ends of the bridge'],
    ["Lost a load on 50 Avenue. Half your gravel's in Alberta now. Over.", "Lost a load on the big hill. Half your gravel's in the Athabasca now. Over."],
    ['44 Street', 'Franklin Avenue'],
    ['50 Avenue', 'Thickwood Boulevard'],
    ['Highway 16', 'Highway 63'],
    ['out of Lloyd', 'out of Fort Mac'],
    ["shaped like Saskatchewan", 'shaped like Newfoundland'],
    ['Somebody hit the border marker again', 'Somebody hit the welcome sign again'],
    ["Power was out on the Saskatchewan side. I have an alibi. It's on the Alberta side.", "Power was out in Thickwood. I have an alibi. It's in Timberlea."],
    ['Crossed the border eleven times today. Nobody asked me anything.', 'Crossed the bridge eleven times today. Nobody waved once.'],
    ["He'd sell the border to both sides", "He'd sell the bridge to both sides"],
    ['Kitscoty', 'Anzac'],
    ['stuck in Vermilion', 'stuck in Lac La Biche'],
    ['free truck in Wainwright', 'free truck in Conklin'],
    ['Forty guys got sent home from the upgrader', 'Forty guys got sent home from site'],
    ['Upgrader cut a shift', 'Site cut a shift'],
    ["Upgrader's hiring for nights", "Site's hiring for nights"],
    ['Layoffs at the upgrader', 'Layoffs at site'],
    ['The upgrader cut a whole shift', 'They cut a whole shift at site'],
    ['has reached the upgrader', 'has reached site'],
    ['The Ex is in town', 'The fair is in town'],
    ['The Ex is on', 'The fair is on'],
    ['You skipped the Ex for THIS?', 'You skipped the fair for THIS?'],
    ['Farm auction', 'Camp auction'],
    ['Big farm auction south of town. Three tractors, one tank, no questions.', 'They are auctioning off a whole work camp. Three hundred beds, one tank, no questions.'],
    ['out on the grid road. Somebody scratched his ear and now he owns a combine.', 'down Highway 881. Somebody scratched his ear and now he owns forty bunk beds.'],
    ['Fog so thick that', 'Ice fog so thick that'],
    ['grid road', 'lease road'],
  ],
  calgary: [
    ['Check stops on 44 Street and 50 Avenue', 'Check stops on Macleod Trail and 16 Avenue'],
    ["Lost a load on 50 Avenue. Half your gravel's in Alberta now. Over.", "Lost a load on the Deerfoot. Half your gravel's in Airdrie now. Over."],
    ["Truck radio only gets one station and it's farm prices. Canola's up. Over.", "Truck radio only gets one station and it's the Deerfoot report. It's bad. Over."],
    ['44 Street', 'Macleod Trail'],
    ['50 Avenue', '16 Avenue'],
    ['Highway 16', 'Glenmore Trail'],
    ['out of Lloyd', 'out of Calgary'],
    ['Somebody hit the border marker again', 'Somebody hit the big blue ring again'],
    ["Power was out on the Saskatchewan side. I have an alibi. It's on the Alberta side.", "Power was out in the northeast. I have an alibi. It's in the southwest."],
    ['Crossed the border eleven times today. Nobody asked me anything.', 'Crossed the Bow eleven times today. Nobody waved once.'],
    ["He'd sell the border to both sides", "He'd sell you the Peace Bridge twice"],
    ['Kitscoty', 'Bragg Creek'],
    ['stuck in Vermilion', 'stuck in Strathmore'],
    ['free truck in Wainwright', 'free truck in High River'],
    ['Forty guys got sent home from the upgrader', 'Forty guys got sent home from the arena job'],
    ['Upgrader cut a shift', 'The arena job cut a shift'],
    ["Upgrader's hiring for nights", "The arena job's hiring for nights"],
    ['Layoffs at the upgrader', 'Layoffs downtown'],
    ['The upgrader cut a whole shift', 'One tower downtown let nine floors go'],
    ['has reached the upgrader', 'has reached the airport'],
    ['at the Ex grounds', 'at the Stampede grounds'],
    ['The Ex is in town', 'Stampede week'],
    ['The Ex is on', 'Stampede is on'],
    ['You skipped the Ex for THIS?', 'You skipped Stampede for THIS?'],
    ['Farm auction out on the grid road', 'Farm auction out past Springbank'],
    ['Take the grid roads', 'Take the back alleys'],
    ['grid road', 'range road'],
  ],
  edmonton: [
    ['Check stops on 44 Street and 50 Avenue', 'Check stops on the Whitemud and the Yellowhead'],
    ["Lost a load on 50 Avenue. Half your gravel's in Alberta now. Over.", "Lost a load on the Henday. Half your gravel's in Sherwood Park now. Over."],
    ["Truck radio only gets one station and it's farm prices. Canola's up. Over.", "Truck radio only gets one station and it's two guys yelling about the power play. Over."],
    ['44 Street', 'Whyte Avenue'],
    ['50 Avenue', 'Jasper Avenue'],
    ['Highway 16', 'The Henday'],
    ['out of Lloyd', 'out of Edmonton'],
    ['Somebody hit the border marker again', 'Somebody hit the High Level Bridge again'],
    ["Power was out on the Saskatchewan side. I have an alibi. It's on the Alberta side.", "Power was out on the south side. I have an alibi. It's on the north side."],
    ['Crossed the border eleven times today. Nobody asked me anything.', 'Crossed the river eleven times today. Nobody waved once.'],
    ["He'd sell the border to both sides", "He'd sell you the Talus Dome one ball at a time"],
    ['Kitscoty', 'Devon'],
    ['stuck in Vermilion', 'stuck in Leduc'],
    ['free truck in Wainwright', 'free truck in Wetaskiwin'],
    ['Forty guys got sent home from the upgrader', 'Forty guys got sent home from the refinery'],
    ['Upgrader cut a shift', 'The refinery cut a shift'],
    ["Upgrader's hiring for nights", "The refinery's hiring for nights"],
    ['Layoffs at the upgrader', 'Layoffs on Refinery Row'],
    ['The upgrader cut a whole shift', 'The refinery cut a whole shift'],
    ['has reached the upgrader', 'has reached Refinery Row'],
    ['at the Ex grounds', 'at the Macdonald'],
    ['The Ex is in town', 'K-Days is on'],
    ['The Ex is on', 'K-Days is on'],
    ['You skipped the Ex for THIS?', 'You skipped K-Days for THIS?'],
    ['Farm auction out on the grid road', 'Farm auction out past Nisku'],
    ['Take the grid roads', 'Take the back alleys'],
    ['grid road', 'range road'],
  ],
};
const MORE = {
  fortmac() {
    Object.assign(BONUS.oil, { name: 'Oil sand', say: 'Oil sand right under the lot.' });
    Object.assign(BONUS.rail, { name: 'Crew bus stop', say: 'Every bus to site stops right here.' }); // no trains in town any more
    // Lloyd has its border. Fort Mac has turnaround: a few weeks when the plants shut down for repairs and the town fills up with trades
    W.EVENT.border = ['Turnaround', ['Turnaround at site. Four thousand trades in town and one open gym.', 'Turnaround season. There is a lineup for the lineup at the Timmies.'], 'Everybody is spending. Your stores make half again as much.'];
    W.MEM.marker = 'You sent nine crew buses through my yard';
    for (const o of [W.TAUNT.ev, W.ROAST.ev]) if (o && o.border) o.border = ["I haven't slept since the crew buses came.", 'Four thousand guys in town and you pick ME?'];
    W.CALL.ev_border = [
      'Turnaround starts tonight. Four thousand trades with cash in their pockets, and the crew buses stop right by {home}. My back hurts.',
      [
        ['Open late', 'Your stores make double for {half}'],
        ["Send the buses through {x}'s yard", '{He} gets the noise. Might see you'],
        ['Find them all a bed', 'The town remembers that. +2 favours'],
      ],
      {
        open: "+There's a lineup around the block. A guy bought nine pairs of socks and a hot tub.",
        yard: "+{x}'s got nine buses idling in the yard and four hundred guys asking when breakfast is.",
        seen: '{x} watched you wave nine buses in with a flashlight. {He} waved back.',
        back: '+Four hundred guys got a bed and a hot supper. Somebody’s mother phoned from Corner Brook to say thanks.',
      },
    ];
  },
  calgary() {
    Object.assign(BONUS.rail, { name: 'By the C-Train', say: 'The platform empties out right at your door.' });
    Object.assign(BONUS.hut, { name: 'Old warehouse', say: 'A big dry building that is already standing.' });
    // Lloyd has its border. Calgary gets film crews, who like to end the world downtown
    W.EVENT.border = ['Movie in town', ['A film crew turned 8 Avenue into the end of the world. Half of it was like that already.', "They're shooting a zombie movie downtown. Two of the zombies are just guys on their way to work."], 'Film crews pay cash for everything. Your stores make half again as much.'];
    W.MEM.marker = 'You sent forty zombies through my yard';
    for (const o of [W.TAUNT.ev, W.ROAST.ev]) if (o && o.border) o.border = ['A zombie ate his lunch on my step. Very polite.', 'I had forty zombies in the yard and you pick ME?'];
    W.CALL.ev_border = [
      "There's a film crew by {home}. They want it to look like the end of the world. I told them to leave it how it is. They pay cash for coffee. My back hurts.",
      [
        ['Open late', 'Your stores make double for {half}'],
        ["Send the zombies to {x}'s yard", '{He} gets the noise. Might see you'],
        ['Feed the whole crew', 'The town remembers that. +2 favours'],
      ],
      {
        open: "+There's a lineup around the block and it's all zombies. One of them bought nine coffees and tipped.",
        yard: "+{x} woke up to forty zombies in the yard asking where the bathroom is.",
        seen: '{x} watched you wave forty zombies in with a flashlight. {He} waved back.',
        back: '+You fed a hundred and ten people and a horse. Your street is in the movie now. It blows up in the first five minutes.',
      },
    ];
  },
  edmonton() {
    Object.assign(BONUS.rail, { name: 'By the LRT', say: 'The train lets everybody out right at your door.' });
    Object.assign(BONUS.hut, { name: 'Old warehouse', say: 'A big dry building that is already standing.' });
    // Lloyd has its border. Edmonton has the playoffs
    W.EVENT.border = ['Playoff night', ['It went to game seven. Nobody in this city has slept since Tuesday.', 'Whyte Avenue is one long orange hug tonight. Somebody is on a lamp post already.'], 'Everybody is out and everybody is buying. Your stores make half again as much.'];
    W.MEM.marker = 'You sent the whole parade through my yard';
    for (const o of [W.TAUNT.ev, W.ROAST.ev]) if (o && o.border) o.border = ["I've still got people singing on my lawn.", 'Half the city is on my lawn in orange and you pick ME?'];
    W.CALL.ev_border = [
      "They won in overtime and the whole south side is walking past {home} in orange. I hugged a guy. I don't hug. My back hurts.",
      [
        ['Open late', 'Your stores make double for {half}'],
        ["Point the parade at {x}'s yard", '{He} gets the noise. Might see you'],
        ['Hot dogs for everybody', 'The town remembers that. +2 favours'],
      ],
      {
        open: '+You sold out of everything orange by nine. Then a guy bought a traffic cone and wore it home.',
        yard: "+{x}'s got four hundred people singing on the lawn. One of them knows the words.",
        seen: '{x} watched you wave the parade in with a flashlight. {He} waved back.',
        back: "+Two hundred and sixty hot dogs and nobody got hurt. Somebody's grandma started a chant and it was the name of your street.",
      },
    ];
  },
};
const L = SWAP[id];
if (L) {
  const say = (t) => L.reduce((a, [x, y]) => (a.includes(x) ? a.replaceAll(x, y) : a), t),
    walk = (o) => {
      for (const k of Object.keys(o)) {
        if (typeof o[k] === 'string') o[k] = say(o[k]);
        else if (o[k] && typeof o[k] === 'object') walk(o[k]);
      }
    };
  for (const k of Object.keys(W)) if (W[k] && typeof W[k] === 'object') walk(W[k]);
  MORE[id]?.();
}
