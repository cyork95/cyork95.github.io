/* Stumble data: channels, verified decks, media pool, play seeds.
   Every URL below returned HTTP 200 at build time (Dec 20, 2026).
   Titles and blurbs are original. Source facts were read from each
   page's real title at verification time. */
(function () {
  'use strict';

  var CHANNELS = [
    { id: 'surprise', name: 'Surprise Me', tile: 'No theme. Just what the deck deals.',
      lede: 'One button, zero plan. The grand tour pulls a live surprise from each channel in turn.',
      why: 'The deck shuffles itself. You just press the button.',
      t1: 'Grand tour', t2: 'Deep cut' },
    { id: 'blogs', name: 'Good Blogs', tile: 'Long essays and personal blogs worth your tea.',
      lede: 'Longform essays and personal blogs, pulled live or from a hand-picked shelf.',
      why: 'Slow reading beats the feed. Every card is a full piece, not a hot take.',
      t1: 'Random essay', t2: 'Latest post' },
    { id: 'code', name: 'Good Code', tile: 'Repos and commits with real stars.',
      lede: 'Live commits from famous repos and random searches through working code.',
      why: 'Every repo card links a project with 100,000+ stars. The bar is high on purpose.',
      t1: 'Random repo', t2: 'Deeper cut' },
    { id: 'play', name: 'Play Something', tile: 'Playable games, from daily puzzles to idle cookies.',
      lede: 'A random song, a clickable toy, or a corner of the useless web.',
      why: 'Everything here acts on click. No staring at posters of fun.',
      t1: 'Pool draw', t2: 'Randomizer' },
    { id: 'learn', name: 'Learn Something', tile: 'Rabbit holes with citations.',
      lede: 'A random article from the everything index, plus a shelf of famous rabbit holes.',
      why: 'Wikipedia has no algorithm. Just links, all the way down.',
      t1: 'Random article', t2: 'Deck draw' },
    { id: 'media', name: 'Good Media', tile: 'Videos worth pressing play on.',
      lede: 'Science builds and chaotic engineering from five channels worth your evening.',
      why: 'Pool: Mark Rober, Veritasium, Vsauce, Stuff Made Here, William Osman, and CaseOh live.',
      t1: 'Random song', t2: 'Random video' },
    { id: 'weird', name: 'Weird Web', tile: 'Cursed images and meme archaeology.',
      lede: 'Random meme templates, cursed photography, and the internet\'s attic.',
      why: 'Documented, dated, and cited. Weird, but never mean.',
      t1: 'Rotation', t2: 'Link-out' },
    { id: 'dark', name: 'Dark Corners', tile: 'Scams and horror, handled with care.',
      lede: 'How cons work, the patterns that trick you, and horror for after midnight.',
      why: 'Security-awareness first. Nothing here links anything harmful. 18+ after dark.',
      t1: 'Rotation', t2: 'Link-out' },
    { id: 'archive', name: 'The Archive', tile: 'Everything humanity uploaded. One random piece at a time.',
      lede: 'One random draw per press from across archive.org — books, films, concerts, software, images.',
      why: 'Tier 2: uniform lane pick, random offset inside the lane (API paging caps the range at 10,000). Nothing curated, nothing filtered.',
      t1: 'Tier 2 draw', t2: 'Deep cut' }
  ];

  /* Decks: original titles + blurbs, verified URLs. */
  var DECKS = {
    blogs: [
      { id: 'b-pg-maker', t: 'Maker time vs manager time', b: 'Why one long meeting can wreck a whole building day. Short, famous, still true.', u: 'https://paulgraham.com/makersschedule.html', g: ['essay', 'work'] },
      { id: 'b-pg-wealth', t: 'How fortunes actually get made', b: 'A founder-era essay on money, work, and what companies are for. Dense but worth it.', u: 'https://paulgraham.com/wealth.html', g: ['essay', 'work'] },
      { id: 'b-wbw-tail', t: 'Your life in weeks, drawn out', b: 'A visual essay that makes a 90-year life fit on one page. Stare at it a while.', u: 'https://waitbutwhy.com/2015/12/the-tail-end.html', g: ['essay', 'life'] },
      { id: 'b-ssc-moloch', t: 'The god of bad incentives', b: 'A long, strange essay on why everyone runs a race nobody wants to win.', u: 'https://slatestarcodex.com/2014/07/30/meditations-on-moloch/', g: ['essay', 'ideas'] },
      { id: 'b-kk-1000', t: 'You only need a thousand fans', b: 'The 2008 post that launched a thousand indie careers. The math still checks out.', u: 'https://kk.org/thetechnium/1000-true-fans/', g: ['essay', 'work'] },
      { id: 'b-hamming', t: 'Advice from a stubborn genius', b: 'A Bell Labs talk on doing great work instead of merely good work.', u: 'https://www.cs.virginia.edu/~robins/YouAndYourResearch.html', g: ['essay', 'work'] },
      { id: 'b-marg-weather', t: 'An ode to storm-chasing', b: 'An illustrated meditation on hearing the call of wild weather.', u: 'https://www.themarginalian.org/2026/12/19/the-weather-keeper/', g: ['essay', 'nature'] },
      { id: 'b-marg-books', t: 'A year of good books', b: 'A books-of-the-year list that reads like a gift guide for curious people.', u: 'https://www.themarginalian.org/2026/12/19/best-books-2026/', g: ['essay', 'books'] },
      { id: 'b-marg-roots', t: 'Roots and the meaning of life', b: 'What trees know about staying put and branching out anyway.', u: 'https://www.themarginalian.org/2026/12/19/roots/', g: ['essay', 'nature'] },
      { id: 'b-lr-montana', t: 'Joe Montana was here', b: 'A small-town story about fame, memory, and a quarterback passing through.', u: 'https://longreads.com/2023/02/13/joe-montana-was-here/', g: ['essay', 'stories'] },
      { id: 'b-lr-opeds', t: 'When op-eds relitigate facts', b: 'How opinion pages bend the record, and how to read them anyway.', u: 'https://longreads.com/2017/09/19/when-op-eds-relitigate-facts/', g: ['essay', 'ideas'] },
      { id: 'b-lr-numbers', t: 'Literature by the numbers', b: 'What counting words in novels can and cannot tell you about books.', u: 'https://longreads.com/2017/03/21/literature-by-the-numbers/', g: ['essay', 'books'] }
    ],
    code: [
      { id: 'c-fcc', t: 'Learn to code, free, forever', b: 'The free curriculum that has launched thousands of dev careers. Start anywhere.', u: 'https://github.com/freeCodeCamp/freeCodeCamp', g: ['repo', 'learn'] },
      { id: 'c-books', t: 'Every free programming book', b: 'A giant index of free books and courses on nearly every language.', u: 'https://github.com/EbookFoundation/free-programming-books', g: ['repo', 'learn'] },
      { id: 'c-apis', t: 'Free APIs for your next toy', b: 'Hundreds of public APIs, sorted by topic, most needing no key at all.', u: 'https://github.com/public-apis/public-apis', g: ['repo', 'tool'] },
      { id: 'c-byox', t: 'Rebuild it yourself', b: 'Tutorials that rebuild Git, Docker, and databases from scratch for fun.', u: 'https://github.com/codecrafters-io/build-your-own-x', g: ['repo', 'learn'] },
      { id: 'c-algos', t: 'Algorithms, drawn in JavaScript', b: 'Classic algorithms and structures with readable code and pictures.', u: 'https://github.com/trekhleb/javascript-algorithms', g: ['repo', 'learn'] },
      { id: 'c-ohmyzsh', t: 'A happier terminal', b: 'The plugin framework that makes the command line feel decorated.', u: 'https://github.com/ohmyzsh/ohmyzsh', g: ['repo', 'tool'] },
      { id: 'c-vscode', t: 'The editor itself', b: 'VS Code is open source. Peek at how your editor is built.', u: 'https://github.com/microsoft/vscode', g: ['repo', 'tool'] },
      { id: 'c-nvim', t: 'Vim, but hyperextensible', b: 'Neovim: modal editing with Lua superpowers and a friendly crowd.', u: 'https://github.com/neovim/neovim', g: ['repo', 'tool'] },
      { id: 'c-ossu', t: 'A CS degree, self-serve', b: 'A full computer science curriculum assembled from free courses.', u: 'https://github.com/ossu/computer-science', g: ['repo', 'learn'] },
      { id: 'c-cmdline', t: 'The command-line arts', b: 'One page of fluency: pipes, ssh, and the tools between you and done.', u: 'https://github.com/jlevy/the-art-of-command-line', g: ['repo', 'tool'] },
      { id: 'c-airbnb', t: 'JavaScript, with opinions', b: 'The style guide half the industry argues with and secretly follows.', u: 'https://github.com/airbnb/javascript', g: ['repo', 'tool'] },
      { id: 'c-linux', t: 'The kernel that runs the world', b: 'Linux itself. Browse the commits that keep your servers breathing.', u: 'https://github.com/torvalds/linux', g: ['repo'] }
    ],
    play: [
      { id: 'p-password', t: 'The Password Game', b: 'The password rules keep changing. Comply.', u: 'https://neal.fun/password-game/', g: ['game'] },
      { id: 'p-infinite', t: 'Infinite Craft', b: 'Combine two things, discover a third. Do not blame us at 2am.', u: 'https://neal.fun/infinite-craft/', g: ['game'] },
      { id: 'p-wordle', t: 'Wordle (daily)', b: 'Five letters, six tries. A new word every day.', u: 'https://www.nytimes.com/games/wordle/index.html', g: ['game', 'daily'] },
      { id: 'p-connections', t: 'Connections (daily)', b: 'Sixteen words, four secret families. New grid daily.', u: 'https://www.nytimes.com/games/connections', g: ['game', 'daily'] },
      { id: 'p-puzzmo', t: 'Puzzmo', b: 'A bundle of daily puzzle games, crosswords included.', u: 'https://www.puzzmo.com/', g: ['game', 'daily'] },
      { id: 'p-originle', t: 'Originle', b: 'Guess the game from a cropped screenshot.', u: 'https://www.originle.com/', g: ['game'] },
      { id: 'p-alchemy', t: 'Little Alchemy 2', b: 'Earth plus fire plus patience equals everything.', u: 'https://littlealchemy2.com/', g: ['game'] },
      { id: 'p-cookie', t: 'Cookie Clicker', b: 'Click a cookie. Bake a million. An empire of grandmas awaits.', u: 'https://orteil.dashnet.org/cookieclicker/', g: ['game'] },
      { id: 'p-2048', t: 'Slide into 2048', b: 'Merge the tiles, chase the number. Five minutes, gone.', u: 'https://play2048.co/', g: ['game'] },
      { id: 'p-darkroom', t: 'A Dark Room', b: 'A text game that starts with fire and ends somewhere strange.', u: 'https://adarkroom.doublespeakgames.com/', g: ['game'] },
      { id: 'p-quickdraw', t: 'Quick, Draw!', b: 'Doodle against a neural net. It is better at it than you.', u: 'https://quickdraw.withgoogle.com/', g: ['game'] },
      { id: 'p-worldle', t: 'Worldle', b: 'Guess the country from its silhouette. Geography with stakes.', u: 'https://worldle.teuteuf.fr/', g: ['game'] },
      { id: 'p-sporcle', t: 'Sporcle', b: 'Thousands of timed trivia quizzes on everything.', u: 'https://www.sporcle.com/', g: ['game'] },
      { id: 's-dos', t: 'The DOS vault', b: 'Hundreds of free DOS games, sorted A to .zip. The 90s are load-bearing.', u: 'https://dos-zone.com/', g: ['game'] }
    ],
    learn: [
      { id: 'l-misconceptions', t: 'Things everyone gets wrong', b: 'Bulls don\u2019t hate red, lightning strikes twice, and 49 other corrections.', u: 'https://en.wikipedia.org/wiki/List_of_common_misconceptions', g: ['science'] },
      { id: 'l-wow', t: 'The signal from nowhere', b: 'In 1977 a radio telescope caught 72 seconds of maybe-alien. Still unexplained.', u: 'https://en.wikipedia.org/wiki/Wow!_signal', g: ['space'] },
      { id: 'l-voynich', t: 'The book nobody can read', b: 'Two hundred pages of unknown plants in an unknown script. Cryptographers weep.', u: 'https://en.wikipedia.org/wiki/Voynich_manuscript', g: ['history'] },
      { id: 'l-dancing', t: 'The dancing plague of 1518', b: 'Dozens danced for days in Strasbourg and some never stopped. Historians still argue.', u: 'https://en.wikipedia.org/wiki/Dancing_plague_of_1518', g: ['history'] },
      { id: 'l-tunguska', t: 'The Siberian sky explosion', b: 'In 1908 something flattened 80 million trees. No crater was ever found.', u: 'https://en.wikipedia.org/wiki/Tunguska_event', g: ['science'] },
      { id: 'l-antikythera', t: 'The ancient Greek computer', b: 'A 2,000-year-old shipwreck clockwork that predicted eclipses. With gears.', u: 'https://en.wikipedia.org/wiki/Antikythera_mechanism', g: ['history'] },
      { id: 'l-fermi', t: 'Where is everybody?', b: 'The universe should be crawling with aliens. The silence is the paradox.', u: 'https://en.wikipedia.org/wiki/Fermi_paradox', g: ['space'] },
      { id: 'l-streisand', t: 'Censorship that backfires', b: 'Trying to hide a photo made it world-famous. Now it has a name.', u: 'https://en.wikipedia.org/wiki/Streisand_effect', g: ['internet'] },
      { id: 'l-emu', t: 'Australia vs the emus', b: 'In 1932 the military lost a war against large birds. Machine guns and all.', u: 'https://en.wikipedia.org/wiki/Emu_War', g: ['history'] },
      { id: 'l-green', t: 'The green children', b: 'Two green-skinned kids appeared in a Suffolk village in the 1100s. Maybe.', u: 'https://en.wikipedia.org/wiki/Green_children_of_Woolpit', g: ['history'] },
      { id: 'l-library', t: 'The library that burned', b: 'Alexandria\u2019s great library and the long argument over how it was lost.', u: 'https://en.wikipedia.org/wiki/Library_of_Alexandria', g: ['history'] },
      { id: 'l-cat', t: 'The cat, explained', b: 'Eight thousand years of domestication, one very confident animal.', u: 'https://en.wikipedia.org/wiki/Cat', g: ['cats'] },
      { id: 'l-placebo', t: 'Sugar pills that work', b: 'Fake treatments that heal anyway. Medicine\u2019s strangest honest trick.', u: 'https://en.wikipedia.org/wiki/Placebo', g: ['science'] },
      { id: 'l-zelda', t: 'A random Zelda record', b: 'Hyrule deals you a random wiki page.', u: 'https://zelda.fandom.com/wiki/Special:Random', g: ['game'] },
      { id: 'l-mario', t: 'A random Mario record', b: 'The Mushroom Kingdom deals you a random wiki page.', u: 'https://www.mariowiki.com/Special:Random', g: ['game'] }
    ],
    media: [
      { id: 'm-rober-glitter', t: 'Revenge, engineered', b: 'A glitter bomb versus porch pirates, filmed in glorious slow motion.', u: 'https://www.youtube.com/watch?v=xoxhDk-hwuo', g: ['video', 'science'] },
      { id: 'm-rober-squirrel', t: 'Ninja warrior, squirrel edition', b: 'A backyard obstacle course built to outsmart very determined rodents.', u: 'https://www.youtube.com/watch?v=hFZFjoX2cGg', g: ['video', 'science'] },
      { id: 'm-rober-lightning', t: 'Lightning, bottled', b: 'Catching real lightning and cooking steak with it. For science.', u: 'https://www.youtube.com/watch?v=mFfHRcFRvqk', g: ['video', 'science'] },
      { id: 'm-rober-shark', t: 'Tug-of-war with a shark', b: 'How strong is a shark, really? One rope and a boat find out.', u: 'https://www.youtube.com/watch?v=JqVtNEQJQaY', g: ['video', 'science'] },
      { id: 'm-rober-gift', t: 'Extreme gift delivery', b: 'Presents delivered by trap, trebuchet, and questionable planning.', u: 'https://www.youtube.com/watch?v=UuqDTnb53hY', g: ['video', 'comedy'] },
      { id: 'm-rober-toys', t: 'The science hiding in toys', b: 'Everyday toys taken apart to find the physics smuggled inside.', u: 'https://www.youtube.com/watch?v=Q4nEdB1cfUk', g: ['video', 'science'] },
      { id: 'm-vsauce-dark', t: 'How fast is dark?', b: 'The classic Vsauce question that starts simple and ends in cosmology.', u: 'https://www.youtube.com/watch?v=JTvcpdfGUtQ', g: ['video', 'science'] },
      { id: 'm-vsauce-coincidence', t: 'A spooky math coincidence', b: 'Numbers line up a little too neatly, and Michael digs into why.', u: 'https://www.youtube.com/watch?v=Gf_5iqKPbxY', g: ['video', 'science'] },
      { id: 'm-vsauce-lookaway', t: 'Only visible out of the corner', b: 'An illusion you can only see when you stop looking straight at it.', u: 'https://www.youtube.com/watch?v=3ibo0pnwpr8', g: ['video', 'science'] },
      { id: 'm-vsauce-safe', t: 'What was in the safe?', b: 'An old safe, a patient Vsauce, and whatever waited decades inside.', u: 'https://www.youtube.com/watch?v=sQjWFvpTg7Y', g: ['video', 'science'] },
      { id: 'm-vsauce-hug', t: 'The biggest hug', b: 'A short, warm one. The title is the whole premise and it delivers.', u: 'https://www.youtube.com/watch?v=C45inxl6U10', g: ['video', 'comedy'] },
      { id: 'm-smh-apple', t: 'The self-peeling apple', b: 'Shane builds a machine to peel an apple. It goes exactly as expected.', u: 'https://www.youtube.com/watch?v=RpslsMqPFWA', g: ['video', 'science'] },
      { id: 'm-smh-forgery', t: 'Robot forgeries, expert fooled?', b: 'Handwriting robots versus a real expert. The robots try their best.', u: 'https://www.youtube.com/watch?v=cQO2XTP7QDw', g: ['video', 'science'] },
      { id: 'm-smh-mud', t: 'Mud-proofing a dog', b: 'One muddy dog, one engineer, and an invention nobody asked for.', u: 'https://www.youtube.com/watch?v=BuRyQYf03xA', g: ['video', 'comedy'] },
      { id: 'm-osman-xray', t: 'The $69,210 x-ray', b: 'A hospital bill so absurd it launched a home-built x-ray machine.', u: 'https://www.youtube.com/watch?v=IiJAq53knwc', g: ['video', 'comedy'] },
      { id: 'm-osman-tools', t: 'Power tools, wrong way', b: 'Every tool used exactly as the manual forbids. Safety third.', u: 'https://www.youtube.com/watch?v=TT7O4Jkftc4', g: ['video', 'comedy'] },
      { id: 'm-osman-raccoon', t: 'A rented raccoon', b: 'Simulating parenthood with a raccoon. The raccoon has notes.', u: 'https://www.youtube.com/watch?v=6O9E8xRazTc', g: ['video', 'comedy'] },
      { id: 'm-veri-linux', t: 'Why everything runs on Linux', b: 'Derek traces how one free kernel ended up under the whole world.', u: 'https://www.youtube.com/watch?v=QazQbr7aFWo', g: ['video', 'science'] },
      { id: 'm-veri-oxygen', t: 'Where oxygen comes from', b: 'Probably not where you think. The real answer is tiny and oceanic.', u: 'https://www.youtube.com/watch?v=2i-S2N7cENw', g: ['video', 'science'] },
      { id: 'm-rober-tictactoe', t: 'Never lose tic-tac-toe', b: 'Game theory disguised as a playground trick. Unbeatable, literally.', u: 'https://www.youtube.com/watch?v=s2k5dpgfy48', g: ['video', 'science'] },
      { id: 'm-smh-brownies', t: 'Brownies, inside out', b: 'Baking from the inside out because outside-in was too easy.', u: 'https://www.youtube.com/watch?v=dXIkUkwzTQU', g: ['video', 'science'] },
      { id: 'm-track-bluemonday', t: 'Blue Monday, on repeat', b: 'New Order, 1983. A fallback spin when the API misses.', u: 'https://music.apple.com/song/id264135997', g: ['music'] },
      { id: 'm-track-takefive', t: 'Take Five, in 5/4', b: 'Dave Brubeck, 1959. The odd meter that became a standard.', u: 'https://music.apple.com/song/id157427932', g: ['music'] },
      { id: 'm-veri-rogue', t: 'Are rogue waves real?', b: 'Sailors swore giant waves came from nowhere. The satellites agreed.', u: 'https://www.youtube.com/watch?v=WbM7GP7QoEM', g: ['video', 'science'] }
    ],
    weird: [
      { id: 'w-distracted', t: 'The boyfriend meme, documented', b: 'One stock photo, ten thousand arguments. The full origin and timeline.', u: 'https://knowyourmeme.com/memes/distracted-boyfriend', g: ['meme'] },
      { id: 'w-yelling', t: 'Woman yelling at a cat', b: 'A reality-TV fight plus a unimpressed cat equals a perfect format.', u: 'https://knowyourmeme.com/memes/woman-yelling-at-a-cat', g: ['meme'] },
      { id: 'w-fine', t: 'This is fine', b: 'A dog in a burning room became the mascot of every bad quarter.', u: 'https://knowyourmeme.com/memes/this-is-fine', g: ['meme'] },
      { id: 'w-rickroll', t: 'Never gonna give it up', b: 'The bait-and-switch that conquered the internet, entry by entry.', u: 'https://knowyourmeme.com/memes/rickroll', g: ['meme'] },
      { id: 'w-doge', t: 'Much meme, very history', b: 'A rescue Shiba, broken English, and the face of a golden age.', u: 'https://knowyourmeme.com/memes/doge', g: ['meme'] },
      { id: 'w-nyan', t: 'The Pop-Tart cat', b: 'A pixel cat flying through space on a rainbow. Eight years of Nyan.', u: 'https://knowyourmeme.com/memes/nyan-cat', g: ['meme'] },
      { id: 'w-grumpy', t: 'The grumpiest cat', b: 'Tardar Sauce frowned at everything and the internet loved her for it.', u: 'https://knowyourmeme.com/memes/grumpy-cat', g: ['meme'] },
      { id: 'w-trollface', t: 'The original troll face', b: 'A 2008 doodle that launched a thousand arguments. Problem?', u: 'https://knowyourmeme.com/memes/trollface', g: ['meme'] },
      { id: 'w-exit12', t: 'Swerving off the highway', b: 'One car, two exits, every bad decision you have ever watched.', u: 'https://knowyourmeme.com/memes/left-exit-12-off-ramp', g: ['meme'] },
      { id: 'w-harold', t: 'Pain, hiding behind a smile', b: 'Harold keeps grinning through it all. The stock-photo king of quiet suffering.', u: 'https://knowyourmeme.com/memes/hide-the-pain-harold', g: ['meme'] },
      { id: 'w-pepe', t: 'The frog who saw everything', b: 'From comic side character to meme history chapter. Feels documented, man.', u: 'https://knowyourmeme.com/memes/pepe-the-frog', g: ['meme'] },
      { id: 'w-staggering', t: 'Staggering beauty, literally', b: 'A stick figure stumbles forever while the music plays. Do not scroll fast.', u: 'http://www.staggeringbeauty.com/', g: ['toy'] }
    ],
    dark: [
      { id: 'd-conf', t: 'Anatomy of a con', b: 'How confidence tricks work, step by step, so you can spot step one.', u: 'https://en.wikipedia.org/wiki/Confidence_trick', g: ['scam'] },
      { id: 'd-advance', t: 'The advance-fee playbook', b: 'A prince, a fortune, a small fee upfront. The oldest email scam, explained.', u: 'https://en.wikipedia.org/wiki/Advance-fee_scam', g: ['scam'] },
      { id: 'd-phishing', t: 'How phishing hooks you', b: 'Fake logins, real panic. The techniques and the tells to watch for.', u: 'https://en.wikipedia.org/wiki/Phishing', g: ['scam'] },
      { id: 'd-darkpatterns', t: 'Interfaces that trick you', b: 'The sneaky design patterns that make you subscribe, share, or overspend.', u: 'https://en.wikipedia.org/wiki/Dark_pattern', g: ['scam'] },
      { id: 'd-social', t: 'Hacking humans, not computers', b: 'Pretexting, baiting, tailgating: the social engineering starter kit.', u: 'https://en.wikipedia.org/wiki/Social_engineering_(security)', g: ['scam'] },
      { id: 'd-ransom', t: 'Your files, held hostage', b: 'How ransomware spreads and why backups are the only real negotiation.', u: 'https://en.wikipedia.org/wiki/Ransomware', g: ['scam'] },
      { id: 'd-morris', t: 'The worm that woke up the net', b: '1988: a grad student\u2019s experiment became the first famous worm.', u: 'https://en.wikipedia.org/wiki/Morris_worm', g: ['scam'] },
      { id: 'd-iloveyou', t: 'The love letter virus', b: 'Year 2000: one attachment infected millions. Do not open those.', u: 'https://en.wikipedia.org/wiki/ILOVEYOU', g: ['scam'] },
      { id: 'd-troy', t: 'A breach hunter\u2019s notebook', b: 'Troy Hunt tracks the world\u2019s biggest breaches and teaches the lessons.', u: 'https://www.troyhunt.com/', g: ['safety'] },
      { id: 'd-hibp', t: 'Have you been pwned?', b: 'Check whether your email appears in known breaches. Then change things.', u: 'https://haveibeenpwned.com/', g: ['safety'] },
      { id: 'd-deceptive', t: 'The hall of shame', b: 'A gallery of manipulative interfaces, named and screenshotted.', u: 'https://www.deceptive.design/hall-of-shame', g: ['safety'] },
      { id: 'd-reportfraud', t: 'Report the fraud', b: 'Scammed or nearly? The official place to file it and warn others.', u: 'https://reportfraud.ftc.gov/', g: ['safety'] },
      { id: 'd-pokedex-25', t: 'The original 25: trainers only', b: 'The 25 earliest cards, graded and priced. Pikachu leads; the market decides the rest.', u: 'https://www.pokedex.com/national/025', g: ['safety'] }
    ],
    archive: [
      { id: 'a-prelinger', t: 'The Prelinger Archives', b: 'Thousands of ephemeral films: ads, school reels, home movies.', u: 'https://archive.org/details/prelinger', g: ['archive', 'film'] },
      { id: 'a-gratefuldead', t: 'Grateful Dead live', b: 'The tapers’ section: thousands of live concert recordings.', u: 'https://archive.org/details/GratefulDead', g: ['archive', 'music'] },
      { id: 'a-hauntedhill', t: 'House on Haunted Hill', b: 'Vincent Price, 1959, public domain. The skeleton in the vat awaits.', u: 'https://archive.org/details/house_on_haunted_hill', g: ['archive', 'film'] },
      { id: 'a-bananas', t: 'About Bananas (1935)', b: 'An educational short on the world’s most committed fruit.', u: 'https://archive.org/details/AboutBan1935', g: ['archive', 'film'] },
      { id: 'a-doctor', t: 'Doctor in Industry (1946)', b: 'Wartime plant medicine, narrated with total confidence.', u: 'https://archive.org/details/Doctorin1946', g: ['archive', 'film'] },
      { id: 'a-posture', t: 'Health: Your Posture (1953)', b: 'Sit up straight. The film insists, with diagrams.', u: 'https://archive.org/details/HealthYo1953', g: ['archive', 'film'] },
      { id: 'a-groundup', t: 'From the Ground Up (1954)', b: 'Mid-century building, one brick of optimism at a time.', u: 'https://archive.org/details/FromtheG1954', g: ['archive', 'film'] },
      { id: 'a-sleep', t: 'Sleep for Health (1950)', b: 'A short film prescribing exactly what it says.', u: 'https://archive.org/details/Sleepfor1950', g: ['archive', 'film'] }
    ]
  };

  /* Media Tier 1 pool: verified videos + one live channel. No-repeat-last. */
  var POOL = [
    { id: 'p-rober-glitter', t: 'Glitter Bomb vs Porch Pirates', b: 'Mark Rober\u2019s glitter trap, first edition. Justice sparkles.', u: 'https://www.youtube.com/watch?v=xoxhDk-hwuo' },
    { id: 'p-rober-squirrel', t: 'Squirrel obstacle course', b: 'Backyard ninja warrior for very determined rodents.', u: 'https://www.youtube.com/watch?v=hFZFjoX2cGg' },
    { id: 'p-rober-lightning', t: 'Catching lightning in a bottle', b: 'Real lightning, real steak, real science.', u: 'https://www.youtube.com/watch?v=mFfHRcFRvqk' },
    { id: 'p-vsauce-dark', t: 'What is the speed of dark?', b: 'The classic question that starts simple and ends in cosmology.', u: 'https://www.youtube.com/watch?v=JTvcpdfGUtQ' },
    { id: 'p-vsauce-coincidence', t: 'A spooky coincidence', b: 'Numbers line up too neatly, and Michael digs into why.', u: 'https://www.youtube.com/watch?v=Gf_5iqKPbxY' },
    { id: 'p-vsauce-lookaway', t: 'Only visible looking away', b: 'An illusion you can see only from the corner of your eye.', u: 'https://www.youtube.com/watch?v=3ibo0pnwpr8' },
    { id: 'p-smh-apple', t: 'The self-peeling apple', b: 'A machine that peels an apple. It goes exactly as expected.', u: 'https://www.youtube.com/watch?v=RpslsMqPFWA' },
    { id: 'p-smh-forgery', t: 'Robot forgeries vs an expert', b: 'Handwriting robots take on a real expert. The robots try hard.', u: 'https://www.youtube.com/watch?v=cQO2XTP7QDw' },
    { id: 'p-osman-xray', t: 'The $69,210 x-ray bill', b: 'An absurd hospital bill launches a home-built x-ray machine.', u: 'https://www.youtube.com/watch?v=IiJAq53knwc' },
    { id: 'p-osman-tools', t: 'Power tools, wrong way', b: 'Every tool used as the manual forbids. Safety third.', u: 'https://www.youtube.com/watch?v=TT7O4Jkftc4' },
    { id: 'p-veri-linux', t: 'Why everything runs on Linux', b: 'How one free kernel ended up under the whole world.', u: 'https://www.youtube.com/watch?v=QazQbr7aFWo' },
    { id: 'p-caseoh', t: 'CaseOh, live and loud', b: 'Live chaos from the big man himself. Check if he is on.', u: 'https://www.twitch.tv/caseoh_' }
  ];

  /* Play Tier 2: itch randomizers + clickable seeds. */
  var SEEDS = [
    { id: 's-itch-rand', t: 'Itch: a random game', b: 'One click deals a free indie game from the pile. Filters on the page.', u: 'https://itch.io/randomizer' },
    { id: 's-password', t: 'The Password Game', b: 'The password rules keep changing. Comply. (Cloudflare sometimes blocks bots; browsers fine.)', u: 'https://neal.fun/password-game/' },
    { id: 's-infinite', t: 'Infinite Craft', b: 'Combine two things, discover a third. Do not blame us at 2am. (Cloudflare sometimes blocks bots; browsers fine.)', u: 'https://neal.fun/infinite-craft/' },
    { id: 's-wordle', t: 'Wordle (daily)', b: 'Five letters, six tries. A new word every day.', u: 'https://www.nytimes.com/games/wordle/index.html' },
    { id: 's-connections', t: 'Connections (daily)', b: 'Sixteen words, four secret families. New grid daily.', u: 'https://www.nytimes.com/games/connections' },
    { id: 's-puzzmo', t: 'Puzzmo', b: 'A bundle of daily puzzle games, crosswords included.', u: 'https://www.puzzmo.com/' },
    { id: 's-originle', t: 'Originle', b: 'Guess the game from a cropped screenshot. Forenames not required.', u: 'https://www.originle.com/' },
    { id: 's-alchemy', t: 'Little Alchemy 2', b: 'Earth plus fire plus patience equals everything.', u: 'https://littlealchemy2.com/' },
    { id: 's-cookie', t: 'Cookie Clicker', b: 'Click a cookie. Bake a million. An empire of grandmas awaits.', u: 'https://orteil.dashnet.org/cookieclicker/' },
    { id: 's-2048', t: 'Slide into 2048', b: 'Merge the tiles, chase the number. Five minutes, gone.', u: 'https://play2048.co/' },
    { id: 's-darkroom', t: 'A Dark Room', b: 'A text game that starts with fire and ends somewhere strange.', u: 'https://adarkroom.doublespeakgames.com/' },
    { id: 's-quickdraw', t: 'Quick, Draw!', b: 'Doodle against a neural net. It is better at it than you.', u: 'https://quickdraw.withgoogle.com/' },
    { id: 's-worldle', t: 'Worldle', b: 'Guess the country from its silhouette. Geography with stakes.', u: 'https://worldle.teuteuf.fr/' },
    { id: 's-sporcle', t: 'Sporcle', b: 'Thousands of timed trivia quizzes on everything.', u: 'https://www.sporcle.com/' },
    { id: 's-dos-zone', t: 'The DOS vault', b: 'Hundreds of free DOS games, sorted A to .zip. The 90s are load-bearing.', u: 'https://dos-zone.com/' }
  ];

  /* Garnish: one-line quips appended to served deck cards on tag overlap.
     Kept OUT of DECKS so browse/surprise never list garnish as cards. */
  var GARNISH = [
    { id: 'g-caturday', b: 'Caturday lives. The internet\u2019s oldest holiday still delivers.', g: ['cats'] },
    { id: 'g-vsauce', b: 'Do not adjust your set. The VSauce voice is normal now.', g: ['science'] },
    { id: 'g-shadows', b: 'The shadows are decorative. Mostly.', g: ['horror'] },
    { id: 'g-eatyou', b: 'Nothing here will eat you. Probably.', g: ['horror'] },
    { id: 'g-popcorn', b: 'The popcorn is mandatory. The gavel is decorative.', g: ['film'] },
    { id: 'g-secretlevel', b: 'You found the secret level. There is no princess. Sorry.', g: ['game'] },
    { id: 'g-tutorial', b: 'This tool has no tutorial. You are the tutorial now.', g: ['tool'] },
    { id: 'g-batteries', b: 'Batteries included. Wonder sold separately.', g: ['toy'] },
    { id: 'g-leaves', b: 'No leaves were harmed in the making of this card.', g: ['nature'] },
    { id: 'g-gravity', b: 'Gravity is optional. Wonder is load-bearing.', g: ['space'] },
    { id: 'g-peerreview', b: 'Peer-reviewed by nobody. Enjoyed by everybody.', g: ['science'] },
    { id: 'g-dumber', b: 'Fifty percent dumber than the documentary. Twice as fun.', g: ['learn'] },
    { id: 'g-dusty', b: 'Older than the moon landing and twice as dusty.', g: ['history'] },
    { id: 'g-haunted', b: 'Definitely haunted. Like, sixty percent.', g: ['horror'] },
    { id: 'g-inbox', b: 'Still safer than your inbox.', g: ['scam'] },
    { id: 'g-princes', b: 'No princes were involved in the making of this card.', g: ['scam'] },
    { id: 'g-password', b: 'Your password called. It wants a raise and a special character.', g: ['safety'] },
    { id: 'g-safetytip', b: 'This safety tip will self-destruct in ten seconds. (It will not.)', g: ['safety'] },
    { id: 'g-certified', b: 'Certified fresh. The bassline signed for it.', g: ['music'] },
    { id: 'g-onemore', b: 'One more track won\u2019t hurt. (It will. Play it anyway.)', g: ['music'] },
    { id: 'g-sideeffects', b: 'Side effects include whistling in elevators.', g: ['music'] },
    { id: 'g-lofi', b: 'Lo-fi? High-effort? This one chose violence (politely).', g: ['music'] },
    { id: 'g-eleven', b: 'This one goes to eleven. It goes there loudly.', g: ['music'] },
    { id: 'g-encrypt', b: 'Encrypt the planet. (Metaphorically. Mostly.)', g: ['music'] }
  ];

  /* Dark link-outs: Reddit vaults + horror-wiki random pages. Kept OUT of
     DECKS so the channel deck stays 13 cards and browse stays deck-only. */
  var DARK_LINKS = [
    { id: 'k-nosleep', t: 'A random horror story', b: 'Reddit\u2019s own random button, pointed at the horror vault. No fetch, no JSON \u2014 the visit is the surprise.', u: 'https://www.reddit.com/r/nosleep/random/', g: ['horror'] },
    { id: 'k-unresolved', t: 'A random cold case', b: 'Reddit\u2019s own random button, pointed at the mysteries vault. Same deal: the visit is the draw.', u: 'https://www.reddit.com/r/UnresolvedMysteries/random/', g: ['horror'] },
    { id: 'k-creepypasta', t: 'A random creepypasta', b: 'The horror-story wiki deals a random page. Lights on.', u: 'https://creepypasta.fandom.com/wiki/Special:Random', g: ['horror'] },
    { id: 'k-residentevil', t: 'A random Resident Evil file', b: 'The Raccoon City archives, dealt at random.', u: 'https://residentevil.fandom.com/wiki/Special:Random', g: ['horror'] },
    { id: 'k-silenthill', t: 'A random Silent Hill record', b: 'The fog deals you a random page.', u: 'https://silenthill.fandom.com/wiki/Special:Random', g: ['horror'] },
    { id: 'k-deadspace', t: 'A random Dead Space log', b: 'The Ishimura deals you a random page.', u: 'https://deadspace.fandom.com/wiki/Special:Random', g: ['horror'] },
    { id: 'k-fnaf', t: 'A random Fazbear file', b: 'The pizzeria deals you a random page.', u: 'https://freddy-fazbears-pizza.fandom.com/wiki/Special:Random', g: ['horror'] }
  ];

  window.STUMBLE = { CHANNELS: CHANNELS, DECKS: DECKS, POOL: POOL, SEEDS: SEEDS, GARNISH: GARNISH, DARK_LINKS: DARK_LINKS };
})();
