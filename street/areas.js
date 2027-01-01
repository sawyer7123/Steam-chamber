// What the first three characters of a postal code stand for: every one in Alberta and Saskatchewan (from Wikipedia's lists), and the provinces for the rest.
export const AREA = Object.fromEntries(
  `S0A the country around Yorkton
|S0C southeast Saskatchewan
|S0E eastern Saskatchewan
|S0G the country around Regina
|S0H southern Saskatchewan
|S0J northern Saskatchewan
|S0K the country around Saskatoon
|S0L western Saskatchewan
|S0M just east of Lloyd, out to Maidstone
|S0N southwest Saskatchewan
|S0P the far northeast of Saskatchewan
|S2V Buena Vista
|S3N Yorkton
|S4A Estevan
|S4H Weyburn
|S4K Regina, Sherwood
|S4L White City
|S4M Regina
|S4N Regina, northeast and east central
|S4P Regina, central
|S4R Regina, north central
|S4S Regina, south
|S4T Regina, west
|S4V Regina, southeast
|S4W Regina, southwest
|S4X Regina, northwest
|S4Y Regina, northwest
|S4Z Regina, northeast
|S6H Moose Jaw, southeast
|S6J Moose Jaw, northeast
|S6K Moose Jaw, west
|S6V Prince Albert, central
|S6W Prince Albert, southwest
|S6X Prince Albert, east
|S7A RM of Aberdeen
|S7B Saskatoon, Tuscan Ridge
|S7C Saskatoon, Shields
|S7H Saskatoon, east central
|S7J Saskatoon, south central
|S7K Saskatoon, north central
|S7L Saskatoon, west
|S7M Saskatoon, southwest
|S7N Saskatoon, university side
|S7P Saskatoon, north
|S7R Saskatoon, northwest
|S7S Saskatoon, northeast
|S7T Saskatoon, south
|S7V Saskatoon, southeast
|S7W Saskatoon
|S9A North Battleford
|S9H Swift Current
|S9V Lloydminster
|S9X Meadow Lake
|T0A northeast Alberta, around St. Paul
|T0B east central Alberta, around Viking
|T0C central Alberta, around Rimbey
|T0E west of Edmonton, out to Jasper
|T0G north of Edmonton, up to Slave Lake
|T0H the Peace Country
|T0J the Badlands, around Drumheller
|T0K the deep south, around Pincher Creek
|T0L south of Calgary, around Nanton
|T0M between Calgary and Red Deer
|T0P the bush around Fort McMurray
|T0V Fitzgerald, up at the border with the Territories
|T1A Medicine Hat, central
|T1B Medicine Hat, south
|T1C Medicine Hat, north
|T1G Taber
|T1H Lethbridge, north
|T1J Lethbridge, west and central
|T1K Lethbridge, west and south
|T1L Banff
|T1M Coaldale
|T1P Strathmore
|T1R Brooks
|T1S Okotoks
|T1V High River
|T1W Canmore
|T1X Chestermere
|T1Y Calgary, Rundle
|T1Z Rocky View
|T2A Calgary, Penbrooke Meadows
|T2B Calgary, Forest Lawn
|T2C Calgary, Lynnwood Ridge
|T2E Calgary, Bridgeland
|T2G Calgary, Inglewood
|T2H Calgary, Highfield
|T2J Calgary, Queensland
|T2K Calgary, Thorncliffe
|T2L Calgary, Brentwood
|T2M Calgary, Mount Pleasant
|T2N Calgary, Kensington
|T2P Calgary, City Centre
|T2R Calgary, Connaught
|T2S Calgary, Elbow Park
|T2T Calgary, Altadore
|T2V Calgary, Oakridge
|T2W Calgary, Braeside
|T2X Calgary, Midnapore
|T2Y Calgary, Millrise
|T2Z Calgary, Douglas Glen
|T3A Calgary, Dalhousie
|T3B Calgary, Montgomery
|T3C Calgary, Rosscarrock
|T3E Calgary, Lakeview
|T3G Calgary, Hawkwood
|T3H Calgary, Discovery Ridge
|T3J Calgary, Martindale
|T3K Calgary, Sandstone
|T3L Calgary, Tuscany
|T3M Calgary, Cranston
|T3N Calgary, far northeast
|T3P Calgary, Symons Valley
|T3R Calgary, far northwest
|T3S Calgary, far southeast
|T3T Tsuut'ina
|T3Z Redwood Meadows
|T4A Airdrie, east
|T4B Airdrie, west
|T4C Cochrane
|T4E Red Deer County
|T4G Innisfail
|T4H Olds
|T4J Ponoka
|T4K Stettler
|T4L Lacombe
|T4M Blackfalds
|T4N Red Deer, central
|T4P Red Deer, north
|T4R Red Deer, south
|T4S Sylvan Lake
|T4T Rocky Mountain House
|T4V Camrose
|T4X Beaumont
|T5A Edmonton, West Clareview
|T5B Edmonton, east north central
|T5C Edmonton, Central Londonderry
|T5E Edmonton, West Londonderry
|T5G Edmonton, north central
|T5H Edmonton, North and East Downtown Fringe
|T5J Edmonton, North Downtown
|T5K Edmonton, south downtown
|T5L Edmonton, North Westmount
|T5M Edmonton, South Westmount
|T5N Edmonton, Glenora
|T5P Edmonton, North Jasper Place
|T5R Edmonton, Central Jasper Place
|T5S Edmonton, West Northwest Industrial
|T5T Edmonton, West Jasper Place
|T5V Edmonton, Central Mistatim
|T5W Edmonton, Central Beverly
|T5X Edmonton, East Castle Downs
|T5Y Edmonton, Horse Hill
|T5Z Edmonton, West Lake District
|T6A Edmonton, North Capilano
|T6B Edmonton, Capilano south
|T6C Edmonton, Central Bonnie Doon
|T6E Edmonton, South Bonnie Doon
|T6G Edmonton, West University
|T6H Edmonton, Southgate
|T6J Edmonton, Kaskitayo
|T6K Edmonton, West Mill Woods
|T6L Edmonton, East Mill Woods
|T6M Edmonton, far southwest
|T6N Edmonton, South Industrial
|T6P Edmonton, East Southeast Industrial
|T6R Edmonton, Riverbend
|T6S Edmonton, North Clover Bar
|T6T Edmonton, The Meadows
|T6V Edmonton, The Palisades
|T6W Edmonton, Heritage Valley
|T6X Edmonton, Ellerslie
|T6Y Edmonton, far southeast
|T7A Drayton Valley
|T7E Edson
|T7N Barrhead
|T7P Westlock
|T7S Whitecourt
|T7V Hinton
|T7X Spruce Grove, north
|T7Y Parkland County
|T7Z Stony Plain
|T8A Sherwood Park, west
|T8B Sherwood Park, southwest
|T8C Sherwood Park, southwest
|T8E Sherwood Park, Ardrossan
|T8G Sherwood Park, east side
|T8H Sherwood Park, northwest
|T8L Fort Saskatchewan
|T8N St. Albert
|T8R Morinville
|T8S Peace River
|T8T Sturgeon County
|T8V Grande Prairie, central
|T8W Grande Prairie, south
|T8X Grande Prairie, east
|T9A Wetaskiwin
|T9C Vegreville
|T9E Leduc
|T9G Devon
|T9H Fort McMurray, downtown side
|T9J Fort McMurray, hilltop
|T9K Fort McMurray, Timberlea side
|T9M Cold Lake
|T9N Bonnyville
|T9S Athabasca
|T9V Lloydminster
|T9W Wainwright
|T9X Vermilion`
    .replace(/\n/g, '')
    .split('|')
    .map((q) => [q.slice(0, 3), q.slice(4)]),
);
export const PROV = {
  A: 'Newfoundland', B: 'Nova Scotia', C: 'PEI', E: 'New Brunswick', G: 'Quebec', H: 'Montreal', J: 'Quebec', K: 'eastern Ontario', L: 'Ontario', M: 'Toronto',
  N: 'southern Ontario', P: 'northern Ontario', R: 'Manitoba', S: 'Saskatchewan', T: 'Alberta', V: 'BC', X: 'up north in the Territories', Y: 'the Yukon',
};
