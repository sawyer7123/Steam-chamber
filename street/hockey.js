// Real hockey nights: every Oilers and Flames game left this season, from the NHL's own schedule (api-web.nhle.com, read on January 1, 2027).
// A web page is not allowed to read their feed, so the games travel with the page. They work with no signal, but nobody in here knows the score.
// OURS: what a game does. Everybody in town is watching, so half the guards are not at their post (plot.js). Clash has nothing like it; "real hockey nights" is from our own first plan.
// Each one: month and day, hour and minute (UTC), E Oilers, C Flames or B both, and who they play. B says where it is played
const YEAR = 2027,
  LIST = `0102 2030 E Red Wings, 0103 0000 C Jets, 0103 2000 E Penguins, 0104 0000 C Blues, 0106 0030 E Predators,
0106 0100 C Panthers, 0108 0100 C Islanders, 0108 0100 E Panthers, 0109 2030 C Lightning, 0109 2030 E Islanders,
0112 0130 E Lightning, 0113 0100 C Blue Jackets, 0114 0200 E Sharks, 0115 0100 C Sharks, 0116 0100 E Blue Jackets,
0117 0300 C Kings, 0118 0000 E Jets, 0119 0130 C Blackhawks, 0121 0300 E Golden Knights, 0122 0000 C Blue Jackets,
0122 0300 E Kings, 0124 0000 C Canadiens, 0124 0300 E Sharks, 0127 0000 C Maple Leafs, 0127 0200 E Avalanche,
0129 0100 C Canadiens, 0129 0200 E Devils, 0130 2030 C Devils, 0131 0000 E Canadiens, 0202 0030 C Golden Knights,
0204 0200 C Mammoth, 0204 0200 E Golden Knights, 0213 0100 E Blues, 0213 0200 C Mammoth, 0214 0000 E Penguins,
0214 0300 C Golden Knights, 0216 0300 C Kings, 0218 0200 C Bruins, 0218 0200 E Avalanche, 0220 0100 C Penguins,
0220 0100 E Bruins, 0222 0000 C Senators, 0223 0030 E Senators, 0225 0100 C Mammoth, 0226 0100 E Predators,
0227 2000 E Stars, 0228 0300 C Canucks, 0302 0130 E Blackhawks, 0304 0130 B in Calgary, 0306 0100 C Blackhawks,
0307 0300 E Blackhawks, 0307 1900 C Jets, 0310 0000 C Capitals, 0310 0100 E Kings, 0312 0100 E Predators,
0313 0000 C Hurricanes, 0314 0000 C Bruins, 0314 0300 E Kraken, 0316 0130 C Predators, 0316 0130 E Avalanche,
0318 0130 C Stars, 0319 0100 E Blues, 0320 0000 C Wild, 0320 1930 E Stars, 0322 0000 C Blues,
0322 0100 E Canucks, 0324 0100 B in Calgary, 0326 0100 C Kings, 0326 0100 E Wild, 0327 1930 E Kings,
0328 0200 C Golden Knights, 0331 0000 C Stars, 0401 0030 E Sharks, 0402 0000 C Blues, 0403 0200 E Golden Knights,
0403 1930 C Predators, 0404 0200 E Ducks, 0406 0130 B in Edmonton, 0408 0000 E Jets, 0409 0100 C Avalanche,
0411 0200 C Canucks, 0411 0200 E Jets`;
const HOUR = 3600e3,
  LONG = 2.75 * HOUR, // with the breaks
  AHEAD = 10 * HOUR; // from this long before the puck drops everybody talks about it
export const games = LIST.split(',').map((q) => {
  const [d, t, k, ...who] = q.trim().split(' '),
    at = Date.UTC(YEAR, +d.slice(0, 2) - 1, +d.slice(2), +t.slice(0, 2), +t.slice(2));
  return { at, to: at + LONG, k, them: who.join(' ') };
});
const name = { E: 'Oilers', C: 'Flames' };
let team = 'E'; // who your town cheers for (towns.js)
export const cheer = (k) => (team = name[k] ? k : 'E');
const ours = (g) => g.k === team || g.k === 'B',
  clock = (ms) => {
    // 7 PM, or 6:30 PM, on the phone's own clock
    const d = new Date(ms),
      h = d.getHours(),
      m = d.getMinutes();
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
  };
const tell = (g, now) => {
  const ab = g.k === 'B',
    d = new Date(g.at),
    today = new Date(now).getDate() === d.getDate(),
    late = d.getHours() >= 17;
  return { at: g.at, to: g.to, ab, us: name[team], them: ab ? name[team === 'E' ? 'C' : 'E'] : g.them, when: `${today ? (late ? 'tonight' : 'today') : 'tomorrow'} at ${clock(g.at)}` };
};
export const on = (now) => {
  const g = games.find((q) => ours(q) && now >= q.at && now < q.to);
  return g ? tell(g, now) : null;
};
export const soon = (now) => {
  const g = games.find((q) => ours(q) && q.at > now && q.at - now < AHEAD);
  return g ? tell(g, now) : null;
};
