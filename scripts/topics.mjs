// What grow.mjs may add.
// Wikidata: each question with its class (or occupation, for people).
const THINGS = `bridge Q12280, museum Q33506, castle Q23413, palace Q16560, cathedral Q2977, skyscraper Q11303, tower Q12518, lighthouse Q39715, stadium Q483110, airport Q1248784, national park Q46169, waterfall Q34038, lake Q23397, desert Q8514, sea Q165, strait Q37901, canal Q12284, peninsula Q34763, archipelago Q33837, glacier Q35666, cave Q35509, beach Q40080, dam Q12323, amusement park Q194195, zoo Q43501, mosque Q32815, temple Q44539, theatre Q24354, mountain range Q46831, bay Q39594, library Q7075, botanical garden Q167346, cat breed Q43577, horse breed Q1160573, cocktail Q134768, bread Q7802, cake Q13276, soup Q41415, salad Q9266, sandwich Q28803, sauce Q178359, sausage Q131419, hat Q80151, martial art Q11417, musical Q2743, opera Q1344, ballet Q41425, painting Q3305213, sculpture Q860861, novel Q8261, fairy tale Q699, manga series Q21198342, newspaper Q11032, magazine Q41298, record label Q18127, constellation Q8928, star Q523, galaxy Q318, comet Q3559, space telescope Q148578, chemical element Q11344, vitamin Q34956, muscle Q7365, operating system Q9135, web browser Q6368, typeface Q17451, writing system Q8192, empire Q48349, battle Q178561, religion Q9174, festival Q132241, sword Q12791, chess opening Q103632, video game console Q8076, orchestra Q42998, book series Q277759, car model Q3231690, motorcycle Q34493, tank Q12876, poem Q5185279, treaty Q131569`
const PEOPLE = `philosopher Q4964182, astronaut Q11631, composer Q36834, film director Q2526255, tennis player Q10833314, basketball player Q3665646, boxer Q11338576, chess player Q10873124, golfer Q11303721, racing driver Q378622, rapper Q2252262, guitarist Q855091, comedian Q245068, fashion designer Q3501317, architect Q42973, economist Q188094, explorer Q11900058, photographer Q33231, swimmer Q10843402`
const COUNTRIES = `India Q668, the USA Q30, the UK Q145, France Q142, Germany Q183, Italy Q38, Spain Q29, Japan Q17, China Q148, Australia Q408, Canada Q16, Brazil Q155`
// Kinds of thing that make a fair question for one country.
const LOCAL = `river Q4022, mountain Q8502, lake Q23397, island Q23442, museum Q33506, castle Q23413, football club Q476028, university Q3918`
const parse = text => text.split(', ').map(t => [t.slice(0, t.lastIndexOf(' ')), t.slice(t.lastIndexOf(' ') + 1)])
const name = t => `Name ${/^([aeio]|u(?!ni))/.test(t) ? 'an' : 'a'} ${t}`
export const IDS = [THINGS, PEOPLE, COUNTRIES, LOCAL].flatMap(parse)
export const TOPICS = [
  ...parse(THINGS).map(([t, id]) => ({ q: name(t), word: t, where: `{ ?i wdt:P31/wdt:P279* wd:${id} } UNION { ?i wdt:P279* wd:${id} }` })),
  ...parse(PEOPLE).map(([t, id]) => ({ q: name(t), word: t, where: `?i wdt:P106 wd:${id}.`, person: true, min: 30 })),
  ...parse(LOCAL).flatMap(([t, id]) => parse(COUNTRIES).map(([c, at]) => ({ q: `${name(t)} in ${c}`, word: t, where: `?i wdt:P31/wdt:P279* wd:${id}; wdt:P17 wd:${at}.` }))),
]
// Wikipedia: everyday questions, each with the categories that hold its answers. Questions the game already has get more answers.
export const EVERYDAY = `
Name something you find in a kitchen | Kitchenware | Food preparation utensils | Cookware and bakeware | Serving utensils | Crockery | Drinkware | Kitchen knives | Cooking appliances
Name a kitchen or household appliance | Home appliances | Cooking appliances
Name something in a bathroom | Bathroom equipment | Personal hygiene products
Name a breakfast food | Breakfast dishes
Name an ice cream flavour | Flavors of ice cream
Name something you can wear | Headgear | Footwear | Jewellery
Name a job that needs a uniform | Law enforcement occupations
Name something people are afraid of | Weather hazards
Name a dessert or sweet | Indian desserts | Chocolate desserts
Name something you find in a classroom | Stationery | Writing implements
Name something you take camping | Camping equipment
Name something in an office | Office equipment | Stationery
Name something you find in a garden | Garden features | Gardening tools
Name a hand tool or power tool | Hand tools | Woodworking hand tools | Power tools
Name something you clean with | Cleaning tools | Cleaning products
Name a piece of furniture | Furniture | Chairs | Tables (furniture) | Beds
Name something you carry things in | Bags | Luggage | Containers
Name something on a bed | Bedding
Name something you wear on your head | Headgear
Name something you wear on your feet | Footwear
Name a hairstyle | Hairstyles
Name a hobby | Hobbies
Name a party game | Party games
Name a children's game | Children's games | Street games | Outdoor games
Name something you find in a hospital | Medical equipment
Name a sauce or condiment | Condiments
Name a street food | Street food
Name an Indian snack | Indian snack foods
Name an Indian bread | Indian breads
Name an Indian sweet | Indian desserts
Name a Christmas food | Christmas food
Name something you see at Christmas | Christmas decorations
Name a superstition | Superstitions
Name an emotion | Emotions
Name a phobia | Phobias
Name a part of a car | Auto parts | Vehicle parts
Name a part of a bicycle | Bicycle parts
Name something used for fishing | Fishing equipment
Name something used for climbing | Climbing equipment
Name something you find in a gym | Exercise equipment
Name a piece of sports equipment | Sports equipment
Name something you see on a street | Street furniture
Name something that gives light | Light sources | Lighting
Name a room in a building | Rooms
Name something you measure with | Measuring instruments
Name a magic trick | Magic tricks
Name a circus skill | Circus skills
Name something used on a farm | Agricultural machinery | Farming tools
Name a type of fabric | Woven fabrics
Name an edible nut or seed | Edible nuts and seeds
Name something that fastens things | Fasteners
`.trim().split('\n').map(l => l.split(' | ')).map(([q, ...categories]) => ({ q, categories }))
