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
