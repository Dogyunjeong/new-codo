/**
 * `journey` is a key in journeys.mjs; the step's author is that journey's owner.
 * `photos` are keys in photoScenes.mjs. `inspiredBy` is another step's key.
 * `likedBy` are keys in people.mjs. Left out: no photos, no link, moment null.
 * `isPrivate` keeps one step to its author, so nobody else likes, comments, saves or
 * quotes it. `happenedDaysAgo` is for a step that happened before the day it was shared.
 */
export const steps = [
  // Jamie: Learning pottery at thirty-four
  {
    key: 'pottery-first-class',
    journey: 'pottery',
    daysAgo: 94,
    content:
      'First class today. I made four bowls and all four collapsed, one of them onto my shoe. Our teacher Ines said the clay can feel when you are holding your breath. I was holding my breath the whole time.',
    photos: ['studio-morning'],
    moment: 'up',
    hashtags: ['#pottery', '#beginner'],
    likedBy: ['priya', 'marcus', 'theo'],
  },
  {
    key: 'pottery-centering',
    journey: 'pottery',
    daysAgo: 61,
    content:
      'Six weeks in and I still cannot centre reliably. Two hours, nothing to keep. I nearly did not write this one down, but it belongs here too.',
    moment: 'down',
    hashtags: ['#pottery'],
    likedBy: ['priya', 'sofia', 'theo', 'marcus'],
  },
  {
    key: 'pottery-kintsugi',
    journey: 'pottery',
    daysAgo: 23,
    content:
      'My favourite mug cracked in the kiln. Ines told me about kintsugi, mending the break with gold so it shows. I have been reading about it all evening and I think I will keep the mug.',
    linkUrl: 'https://en.wikipedia.org/wiki/Kintsugi',
    hashtags: ['#pottery', '#kintsugi'],
    likedBy: ['theo', 'sofia'],
  },
  {
    key: 'pottery-first-mug',
    journey: 'pottery',
    daysAgo: 2,
    content:
      'I drank my coffee out of a mug I made. It is a bit too heavy and the handle only fits two fingers, and I have never liked a mug more. Theo, your one-pen rule got me here: no fixing, just finish it and start the next one.',
    photos: ['first-mug', 'glaze-shelf', 'kiln-glow'],
    isMilestone: true,
    moment: 'up',
    hashtags: ['#pottery', '#handmade', '#smallwins'],
    inspiredBy: 'sketch-hundred-days',
    likedBy: ['priya', 'marcus', 'sofia', 'theo'],
  },

  // Jamie: Back to myself after burnout
  {
    key: 'burnout-day-one',
    journey: 'after-burnout',
    daysAgo: 148,
    content:
      'Handed in my laptop today. I expected relief and mostly felt like I had left the oven on. My doctor said to plan nothing for two weeks. I have already made a list, so that is going well.',
    moment: 'down',
    hashtags: ['#burnout', '#rest'],
    likedBy: ['priya', 'marcus'],
  },
  {
    key: 'burnout-slept-through',
    journey: 'after-burnout',
    daysAgo: 88,
    content:
      'Slept seven hours without waking up to check my phone. The first time since last winter. I made toast and sat by the window and did not feel late for anything.',
    photos: ['window-light'],
    moment: 'up',
    hashtags: ['#burnout', '#sleep', '#smallwins'],
    likedBy: ['priya', 'sofia', 'marcus'],
  },
  {
    key: 'burnout-ten-minutes',
    journey: 'after-burnout',
    daysAgo: 30,
    content:
      "Borrowed Priya's idea and sat on the bathroom floor for ten minutes with the door shut. No app, no candle. My shoulders came down on their own around minute seven.",
    hashtags: ['#mindfulness', '#rest'],
    inspiredBy: 'sit-bathroom-floor',
    likedBy: ['priya'],
  },
  {
    key: 'burnout-slow-walk',
    journey: 'after-burnout',
    daysAgo: 0,
    hoursAgo: 5,
    content:
      'Walked to the reservoir and back with no headphones. A heron stood in the shallows the whole time I was there, doing absolutely nothing, extremely well.',
    photos: ['reservoir-dawn', 'heron-shallows'],
    moment: 'up',
    hashtags: ['#slowdays', '#walking'],
    likedBy: ['priya', 'theo'],
  },

  // Jamie: Letters to Dad (private, so nobody else likes, comments or saves)
  {
    key: 'dad-first-letter',
    journey: 'letters-to-dad',
    daysAgo: 78,
    content:
      'Dad, I still pick up the phone on Sundays around five. Today I let it ring in my head for a while and then told you about the pottery class out loud, in the kitchen, like an idiot. You would have asked what it cost.',
    moment: 'down',
    hashtags: ['#letters'],
  },
  {
    key: 'dad-tomatoes',
    journey: 'letters-to-dad',
    daysAgo: 33,
    content:
      'I found your handwriting on a seed packet in the garage. "Not before May." I planted them in June, sorry. They came up anyway.',
    photos: ['garage-seeds'],
    hashtags: ['#letters'],
  },
  {
    key: 'dad-mug',
    journey: 'letters-to-dad',
    daysAgo: 6,
    content:
      'I made a second mug this week. It is the size of your hand, not mine. I did not plan it that way.',
    moment: 'up',
    hashtags: ['#letters', '#pottery'],
  },

  // Jamie: Learning my grandmother's Korean (older)
  {
    key: 'korean-alphabet',
    journey: 'grandmothers-korean',
    daysAgo: 196,
    content:
      'Learned to read Hangul in one weekend, which everyone says is possible and which I did not believe. I read the back of a soy sauce bottle to Halmoni over the phone and she laughed for a full minute.',
    linkUrl: 'https://en.wikipedia.org/wiki/Hangul',
    moment: 'up',
    hashtags: ['#korean', '#languagelearning'],
    likedBy: ['marcus', 'theo'],
  },
  {
    key: 'korean-dumplings',
    journey: 'grandmothers-korean',
    daysAgo: 47,
    content:
      'Made mandu with Halmoni and understood nearly all of the story about the stolen bicycle. I missed the ending, so she told it again, slower, folding the whole time.',
    photos: ['kitchen-steam', 'dumpling-tray'],
    isMilestone: true,
    moment: 'up',
    hashtags: ['#korean', '#family'],
    likedBy: ['priya', 'sofia', 'theo'],
  },

  // Priya: First year with Mira
  {
    key: 'mira-first-laugh',
    journey: 'first-year-with-mira',
    daysAgo: 128,
    content:
      'Mira laughed today. A proper laugh, at the dog sneezing. We spent the next hour trying to get the dog to sneeze again.',
    moment: 'up',
    isMilestone: true,
    hashtags: ['#firstyear', '#parenting'],
    likedBy: ['jamie', 'sofia', 'marcus', 'theo'],
  },
  {
    key: 'mira-four-am',
    journey: 'first-year-with-mira',
    daysAgo: 52,
    content:
      'Up at four again. I cried in the kitchen, then ate cold rice from the pan and felt slightly better. If you are also awake with a small person: hello, you are doing fine.',
    moment: 'down',
    hashtags: ['#parenting', '#nosleep'],
    likedBy: ['jamie', 'sofia'],
  },
  {
    key: 'mira-first-steps',
    journey: 'first-year-with-mira',
    daysAgo: 1,
    hoursAgo: 3,
    content:
      'Three steps, from the sofa to my knees, and then she sat down and clapped for herself. I would like to be that pleased with my own work, just once.',
    photos: ['living-room-sun'],
    isMilestone: true,
    moment: 'up',
    hashtags: ['#firststeps', '#parenting'],
    likedBy: ['jamie', 'marcus', 'sofia', 'theo'],
  },
  // The latest step of a public journey, with a photo: none of it may show outside.
  {
    key: 'mira-first-day-back',
    journey: 'first-year-with-mira',
    daysAgo: 0,
    hoursAgo: 6,
    isPrivate: true,
    content:
      'First day back at work. I told everyone it went fine. Then I sat in the car park for twenty minutes with her sock in my hand. Not ready to say this out loud yet.',
    photos: ['car-park-dusk'],
    moment: 'down',
    hashtags: ['#parenting', '#backtowork'],
  },

  // Priya: Ten quiet minutes (older)
  {
    key: 'sit-bathroom-floor',
    journey: 'ten-quiet-minutes',
    daysAgo: 101,
    content:
      'The only door that locks is the bathroom, so that is where I meditate now. Ten minutes, back against the bath. Someone knocked at minute four. I counted it as part of the practice.',
    moment: null,
    hashtags: ['#mindfulness', '#tenminutes'],
    likedBy: ['jamie', 'theo', 'sofia'],
  },
  {
    key: 'sit-missed-week',
    journey: 'ten-quiet-minutes',
    daysAgo: 58,
    content:
      'Missed a whole week and noticed I was shorter with everybody. No streak to protect any more, so today I simply sat down again.',
    photos: ['quiet-corner'],
    hashtags: ['#mindfulness', '#startingagain'],
    inspiredBy: 'pottery-centering',
    likedBy: ['jamie', 'marcus'],
  },
  {
    key: 'sit-rain',
    journey: 'ten-quiet-minutes',
    daysAgo: 29,
    content: 'Rain on the skylight for the entire ten minutes. Did not try to do anything with it.',
    moment: 'up',
    hashtags: ['#mindfulness'],
    likedBy: ['theo'],
  },

  // Marcus: From shop floor to web developer
  {
    key: 'dev-first-page',
    journey: 'retail-to-developer',
    daysAgo: 186,
    content:
      'Built my first web page: a price list for the shop, with the labels finally lined up. Took me five hours. If you are starting too, this is the guide that made it click.',
    linkUrl: 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
    moment: 'up',
    hashtags: ['#learntocode', '#careerchange'],
    likedBy: ['jamie', 'theo'],
  },
  {
    key: 'dev-twelfth-no',
    journey: 'retail-to-developer',
    daysAgo: 39,
    content:
      'Rejection number twelve. This one at least wrote back: "strong attitude, not enough experience." I have managed forty people through a December. Going to bed, back at it tomorrow.',
    moment: 'down',
    hashtags: ['#jobsearch', '#careerchange'],
    likedBy: ['jamie', 'priya', 'sofia', 'theo'],
  },
  {
    key: 'dev-one-small-thing',
    journey: 'retail-to-developer',
    daysAgo: 12,
    content:
      "Copied the way Jamie writes down the bad pottery days. Today's bad day: a bug I chased for three hours was a missing comma. Written down, it is almost funny.",
    hashtags: ['#learntocode', '#debugging'],
    inspiredBy: 'pottery-centering',
    likedBy: ['jamie', 'theo'],
  },
  {
    key: 'dev-got-the-job',
    journey: 'retail-to-developer',
    daysAgo: 3,
    content:
      'I got the job. Junior developer, starting on the first. I read the email in the stock room and sat down on a box of kettles until I could stand up again. Eleven years on the shop floor, and now this.',
    photos: ['desk-evening', 'stock-room'],
    isMilestone: true,
    moment: 'up',
    hashtags: ['#careerchange', '#firstjob'],
    likedBy: ['jamie', 'priya', 'sofia', 'theo'],
  },

  // Sofia: Running again after knee surgery
  {
    key: 'run-off-crutches',
    journey: 'running-after-surgery',
    daysAgo: 118,
    content:
      'No more crutches. I walked to the corner shop, bought one banana, and walked home like I had won something.',
    moment: 'up',
    isMilestone: true,
    hashtags: ['#recovery', '#kneesurgery'],
    likedBy: ['priya', 'jamie'],
  },
  {
    key: 'run-swollen-knee',
    journey: 'running-after-surgery',
    daysAgo: 44,
    content:
      'Did too much on Tuesday and my knee is the size of a grapefruit. My physio drew a line on the calendar and said "nothing brave until here." Ice, sofa, sulking.',
    moment: 'down',
    hashtags: ['#recovery'],
    inspiredBy: 'pottery-centering',
    likedBy: ['jamie', 'priya', 'marcus'],
  },
  {
    key: 'run-couch-to-5k',
    journey: 'running-after-surgery',
    daysAgo: 17,
    content:
      'Started the beginner plan my physio likes. One minute running, ninety seconds walking, eight times. I used to warm up with more than this and I still grinned the whole way.',
    linkUrl: 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/',
    hashtags: ['#running', '#recovery'],
    likedBy: ['marcus', 'theo'],
  },
  {
    key: 'run-river-path',
    journey: 'running-after-surgery',
    daysAgo: 4,
    content:
      'Two kilometres along the river without stopping. Slow enough that a man with a pram overtook me. My knee did not say a word.',
    photos: ['river-path', 'river-bridge'],
    moment: 'up',
    hashtags: ['#running', '#recovery', '#smallwins'],
    likedBy: ['jamie', 'priya', 'marcus', 'theo'],
  },

  // Theo: One sketch a day
  {
    key: 'sketch-hundred-days',
    journey: 'sketch-a-day',
    daysAgo: 71,
    content:
      'Day 100. The rule that kept me going: one pen, no rubbing out. A bad drawing takes ten minutes and then it is over. A perfect one never gets started.',
    photos: ['sketchbook-stack'],
    isMilestone: true,
    moment: 'up',
    hashtags: ['#sketchaday', '#drawing'],
    likedBy: ['jamie', 'marcus', 'priya'],
  },
  {
    key: 'sketch-bus-stop',
    journey: 'sketch-a-day',
    daysAgo: 19,
    content:
      'Drew the queue at the bus stop. The woman at the front noticed, turned to show me her good side, and then missed her bus.',
    hashtags: ['#sketchaday', '#peoplewatching'],
    likedBy: ['jamie', 'sofia'],
  },
  {
    key: 'sketch-heavy-week',
    journey: 'sketch-a-day',
    daysAgo: 5,
    content:
      'Mum is in hospital, so this week is seven drawings of the same waiting room chair. She is all right. The chair is not very good.',
    photos: ['waiting-room'],
    moment: 'down',
    hashtags: ['#sketchaday'],
    inspiredBy: 'pottery-centering',
    likedBy: ['jamie', 'priya', 'marcus', 'sofia'],
  },

  // Theo: Allotment 14B (older)
  // The first step of the journey, though it was shared after all the others.
  {
    key: 'allotment-gate-key',
    journey: 'allotment-14b',
    daysAgo: 14,
    happenedDaysAgo: 278,
    content:
      'Found this on my old phone: the day they gave us the key to the gate. We could not get the gate open for the brambles, so we ate our sandwiches on the outside.',
    photos: ['allotment-gate'],
    hashtags: ['#allotment', '#gardening'],
    likedBy: ['marcus', 'sofia'],
  },
  {
    key: 'allotment-brambles',
    journey: 'allotment-14b',
    daysAgo: 260,
    content:
      'Six bin bags of brambles and we can finally see soil. We also found a garden gnome, face down. He stays.',
    photos: ['allotment-field'],
    moment: 'up',
    hashtags: ['#allotment', '#gardening'],
    likedBy: ['sofia', 'priya'],
  },
  {
    key: 'allotment-slugs',
    journey: 'allotment-14b',
    daysAgo: 133,
    content: 'The slugs ate every lettuce in one night. Not some of them. Every one.',
    moment: 'down',
    hashtags: ['#allotment', '#gardening'],
    likedBy: ['jamie', 'marcus'],
  },
  {
    key: 'allotment-first-harvest',
    journey: 'allotment-14b',
    daysAgo: 66,
    content:
      'First real dinner from the plot: carrots shaped like legs, a pile of beans, and nine courgettes nobody asked for. The neighbours have started locking their doors.',
    photos: ['harvest-basket', 'allotment-evening'],
    isMilestone: true,
    moment: 'up',
    hashtags: ['#allotment', '#harvest'],
    likedBy: ['jamie', 'priya', 'sofia'],
  },
];
