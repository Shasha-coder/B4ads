// Writes the search pages and sitemap.xml: node tools/pages.mjs
// Edit the words here, change that page's "updated" date, run it, and commit the result.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { films } from '../public/js/films.js';

const pub = process.argv[2] ? resolve(process.argv[2]) : resolve(import.meta.dirname, '../public'), site = 'https://adillu.com';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const org = { '@type': 'Organization', '@id': `${site}/#studio`, name: 'Adillu', url: `${site}/`, address: { '@type': 'PostalAddress', addressLocality: 'Edmonton', addressRegion: 'AB', addressCountry: 'CA' } };

// One entry for each film in public/js/films.js. The page address is that film's "page".
export const filmPages = {
  shop: {
    updated: '2026-12-28', seconds: 8, link: 'Online shopping ad', product: 'An online shop or shopping app',
    title: 'Online Shopping Ad Example: The Phone That Hands You the Bag', h1: 'An online shopping ad where the phone hands you the bag',
    description: 'Watch an 8-second online shopping ad in which a hand reaches out of a phone and delivers the bag. See how the idea works and how to use it for your store.',
    alt: 'A laughing shopper in a trolley full of bags reaches for a Shop Online bag held out by a hand coming from a giant phone',
    body: `<h2>What happens</h2>
<p>A shopper sits in a trolley that is already full of bags. In front of her stands a phone as tall as she is. A hand comes out of the screen, holding one more bag. She takes it, hugs it, and the phone glows and drops flat on the floor as if its work is done.</p>
<h2>The impossible moment</h2>
<p>A phone can't pass you anything. In this film it does, and that one picture says what online shopping is: you choose on a screen and the thing ends up in your arms. Nobody has to explain delivery, because you just watched it.</p>
<h2>Why it works without sound</h2>
<p>Many people see ads on mute. Here the bag, the phone and her face carry the whole story, against a single flat colour with nothing else to look at. The words on the bag are the only words you need.</p>
<h2>How to borrow the idea for your store</h2>
<ul>
<li><strong>Swap the bag for your bestseller.</strong> The hand can pass out trainers, a cake or a sofa. The stranger the size, the better the joke.</li>
<li><strong>Use the real reaction.</strong> Pick the feeling your customers describe when the parcel arrives, and build the last second around it.</li>
<li><strong>Keep one colour.</strong> A background in your brand colour makes every frame look like yours, even as a still.</li>
</ul>` },
  cartoon: {
    updated: '2026-12-28', seconds: 8, link: 'Potato chips ad', product: 'Snacks and packaged food',
    title: 'Animated Potato Chips Ad Example: One Crunch, One Character', h1: 'An animated potato chips ad built on one crunch',
    description: 'Watch an 8-second animated snack ad with a 3D character, one crunch and a clear look at the pack. See why it works and how to use it for a food brand.',
    alt: 'A 3D animated girl in round glasses and a yellow jumper holds up a red and orange bag of Adillu potato chips',
    body: `<h2>What happens</h2>
<p>A small character in huge glasses bursts in holding a bag of chips. She winks, opens the bag, looks inside and takes one bite. Her eyes close, crumbs fly, and she hugs the bag like a friend before throwing her arms in the air again.</p>
<h2>The impossible moment</h2>
<p>The first bite stops everything. A real person eating a chip is ordinary. A character whose whole face gives in to one crunch is a cartoon version of how a good snack feels, and it makes you want to know what is in the bag.</p>
<h2>What the pack is doing</h2>
<p>The bag faces the camera in almost every shot. It is there in the first second and in the last one, so someone who watches for a moment still sees the name and the colours they will look for on the shelf.</p>
<h2>How to borrow the idea for a food brand</h2>
<ul>
<li><strong>Give the snack a character.</strong> The same face can come back for each flavour, so every new ad starts with someone people already know.</li>
<li><strong>Build around one sound.</strong> A crunch, a fizz or a snap is a story by itself.</li>
<li><strong>End where you started.</strong> When the last pose matches the first, the film loops cleanly on a phone.</li>
</ul>` },
  duck: {
    updated: '2026-12-28', seconds: 10, link: 'Animated logo ad', product: 'A brand name or logo',
    title: 'Animated Logo Ad Example: A Duck Paints the Name', h1: 'An animated logo ad painted by a duck',
    description: 'Watch a 10-second animated logo ad in which a duck knocks over red paint and writes the brand name with its feet. See how to turn a logo into a story.',
    alt: 'A white duck with red paint on its feet sits on the word Adillu, painted in thick red strokes on yellow',
    body: `<h2>What happens</h2>
<p>A duck eyes an open can of red paint, jumps on it and tips it over. Annoyed, it looks at its painted feet, then starts to drag them along the floor. Letter by letter it writes the name. When the last letter is finished, it sits down on it, very pleased with itself.</p>
<h2>The impossible moment</h2>
<p>An accident turns into perfect lettering. You watch the first two letters because the duck is funny, and the rest because you want to know what it is writing. By the time you can read the name, you have followed it one letter at a time.</p>
<h2>Why this beats a spinning logo</h2>
<p>Most logo animations arrive after the story is over, when people have already left. Here the logo <em>is</em> the story. Remove the name and there is no film.</p>
<h2>How to borrow the idea for your logo</h2>
<ul>
<li><strong>Find who would make it.</strong> A bakery's name can be piped by a clumsy glove, a garage's name drawn in tyre marks.</li>
<li><strong>Let something go wrong first.</strong> A small disaster gives people a reason to stay.</li>
<li><strong>Finish on a still.</strong> The last frame should work as a poster, a profile header and the end card of every other ad.</li>
</ul>` },
  world: {
    since: '2026-12-28T21:04:15-05:00',
    updated: '2026-12-28', seconds: 26, link: 'Protein powder ad', product: 'Supplements and drinks',
    title: 'Protein Powder Ad Example: A Desert Inside the Tub', h1: 'A protein powder ad set in a desert inside the tub',
    description: 'Watch a 26-second protein powder ad: two friends play on golden dunes that turn out to be the powder inside a tub. See the idea, shot by shot.',
    alt: 'Two tiny friends stand on yellow powder dunes and look up at a giant spoon coming down into the protein tub',
    body: `<h2>What happens</h2>
<p>A man sits down at home with a tub of protein. The camera goes over the rim, and the powder becomes a landscape of golden dunes where two friends are falling about laughing. Then a spoon the size of a building comes down behind them. We follow the scoop up and out, into cold water, and back to the man in his living room with a bright yellow drink.</p>
<h2>The impossible moment</h2>
<p>The spoon. Until it appears you think you are in a desert. One familiar object changes the size of everything and tells you where you have been all along: inside the product.</p>
<h2>Shot by shot</h2>
<ol>
<li><strong>The room.</strong> Calm, warm and normal, with the tub in the middle of the table.</li>
<li><strong>The dunes.</strong> The product fills the whole frame, and it looks like somewhere you would like to be.</li>
<li><strong>The spoon.</strong> The trick is revealed.</li>
<li><strong>The glass.</strong> Powder meets ice and water, so you see what you would actually drink.</li>
<li><strong>The tub.</strong> Name, flavour and web address, held long enough to read.</li>
</ol>
<h2>How to borrow the idea for a supplement or drink</h2>
<ul>
<li><strong>Change the scale, not the product.</strong> Powder can be a desert, bubbles can be planets, a capsule can be a submarine.</li>
<li><strong>Show the pour.</strong> However strange the middle is, end with the thing people will hold in their hand.</li>
<li><strong>Leave health claims out of the picture.</strong> The film sells taste and mood. Anything about results needs proof and the right wording for your country.</li>
    </ul>` },
  hockey: {
    since: '2026-12-29T09:00:00-07:00',
    updated: '2026-12-29', seconds: 26, link: 'Hockey latte ad', product: 'Superfood lattes and greens',
    title: 'Superfood Latte Ad Example: One Kick Onto the Bench', h1: 'A hockey ad where one kick lands a fan on the bench',
    description: 'Watch a 26-second hockey ad: a fan kicks at the TV and lands on the bench beside his team, where a player drinks a green Adillu bottle.',
    alt: 'A hockey player in a blue and orange jersey drinks from a green Adillu bottle beside his teammates',
    body: `<h2>What happens</h2>
<p>A fan in a yellow hoodie sits on his couch watching hockey. He gets fed up and kicks at the screen. Instead of shattering the TV, the room bursts into white ice and he lands on the team bench beside the players. The star skates away, takes a drink from a green Adillu bottle, and then the fan is back home with a sachet of Adillu Superfood Latte in his hands.</p>
<h2>The impossible moment</h2>
<p>The kick goes through the screen. One frustrated foot turns a living room into the bench of a professional hockey team, and nobody stops to question it. The product is in the captain's hand before anyone has to explain why.</p>
<h2>Why it works for a superfood latte</h2>
<p>Nobody gets excited about a sachet. Show the green bottle in an athlete's hand in the middle of a game and the feeling lands first: this is what you reach for when you need to stay in it. The film closes on the slogan and the cup, so the name and the feeling stay together.</p>
<h2>Shot by shot</h2>
<ol>
<li><strong>The couch.</strong> A normal living room, a fan, a game on TV.</li>
<li><strong>The kick.</strong> The screen answers with a shower of ice instead of breaking.</li>
<li><strong>The bench.</strong> He is inside the game, next to the team.</li>
<li><strong>The bottle.</strong> The player drinks; the green bottle is impossible to miss.</li>
<li><strong>The sachet.</strong> Back home with the product he can actually make.</li>
</ol>
<h2>How to borrow the idea for a drink or supplement</h2>
<ul>
<li><strong>Put the product in the moment people want it.</strong> Not on a table at the end — in the hand of someone doing what your customer wishes they were doing.</li>
<li><strong>Use one clean sound.</strong> A kick, a hit or a skate cut gives the cut its rhythm without dialogue.</li>
<li><strong>Do not claim results.</strong> The film sells the feeling of being ready. Anything about performance or health needs proof and careful wording.</li>
</ul>` }
};
const all = films.filter(f => filmPages[f.id]).map(f => ({ ...f, ...filmPages[f.id] }));
const missing = films.filter(f => !f.page || !filmPages[f.id]);
if (missing.length) { console.error(`No search page for: ${missing.map(f => f.id).join(', ')}. Add "page" in films.js and words in tools/pages.mjs.`); process.exit(1); }

const mediaOf = f => f.media || f.id;
const card = (f, tag = 'h3') => `<li><a class="film-card" href="${f.page}"><img src="/media/${mediaOf(f)}.webp" width="1280" height="720" loading="lazy" decoding="async" alt="${esc(f.alt)}"><${tag}>${esc(f.link)}</${tag}><p>${esc(f.product)} · ${f.seconds} seconds</p></a></li>`;
const cards = (list, tag) => `<ul class="film-cards">\n${list.map(f => card(f, tag)).join('\n')}\n</ul>`;
const still = (id, name, alt) => `<img class="still" src="/media/${name}.webp" width="640" height="360" loading="lazy" decoding="async" alt="${esc(alt)}">`;

const pages = [
  { path: '/films', updated: '2026-12-29', crumb: 'Films', title: 'AI Video Ad Examples: Watch Our Films | Adillu',
    h1: 'AI video ad examples you can watch and borrow from',
    description: 'Watch short AI video ads made by Adillu for shopping, snacks, supplements and logos, with a plain breakdown of the idea behind each one.',
    lead: 'Each film is built around one moment that could never happen, chosen because it explains the product. Open one to watch it with sound and see how the idea works.',
    body: `${cards(all, 'h2')}
<h2>What these films are</h2>
<p>They are concept films. We made up the products and put our own name on them, so nobody commissioned them and we don't claim any sales results. They are here to show how we think and what a finished ad looks like.</p>
<h2>What to look for</h2>
<ul>
<li><strong>The first second.</strong> Is there something you want explained?</li>
<li><strong>The impossible part.</strong> Could you describe it to a friend in one sentence?</li>
<li><strong>The product.</strong> If you take it out, does the story fall apart? It should.</li>
</ul>
<p>Want the method behind them? Read <a href="/guides/video-ad-hooks">how to write a video ad hook</a>, or see <a href="/ai-video-ads">how we make AI video ads</a>.</p>` },

  { path: '/ai-video-ads', updated: '2026-12-28', crumb: 'AI video ads', title: 'AI Video Ads for Brands | Adillu Video Ad Studio',
    h1: 'AI video ads made by a studio, not a template',
    description: 'Adillu is an AI video ad studio. We make short ads around one impossible moment that shows why to buy, with human direction, editing and sound.',
    lead: 'Adillu makes short video ads with AI tools and human direction. You tell us what you sell. We find one impossible moment that shows why someone should buy it, then make the film around it.',
    body: `<p><button class="btn yellow big" type="button" data-talk>Get a free first idea</button></p>
<h2>What you get</h2>
<ul>
<li><strong>An idea made for your product.</strong> You see the idea and agree to it before any film gets made.</li>
<li><strong>Film camera work.</strong> Close-ups, low angles and slow motion that keep attention on the product.</li>
<li><strong>Sound.</strong> Effects, music and a voice-over when the story needs one.</li>
<li><strong>A finish that is yours.</strong> The story ends on your name or turns into your logo.</li>
<li><strong>The shape you need.</strong> Vertical for Reels, TikTok and Shorts, or wide for YouTube and your website.</li>
</ul>
<h2>Watch what that looks like</h2>
${cards(all)}
<h2>AI video ad studio or AI ad generator?</h2>
<p>Both use AI. They solve different problems.</p>
<div class="table"><table>
<thead><tr><th scope="col"></th><th scope="col">AI ad generator</th><th scope="col">Adillu</th></tr></thead>
<tbody>
<tr><th scope="row">Who has the idea</th><td>You do, or a template does</td><td>We pitch one and refine it with you</td></tr>
<tr><th scope="row">Who makes it</th><td>You, in the app</td><td>Our studio</td></tr>
<tr><th scope="row">Good for</th><td>Many quick versions of a simple message</td><td>One film people remember</td></tr>
<tr><th scope="row">How you pay</th><td>Usually a subscription</td><td>A quote for each brief</td></tr>
</tbody></table></div>
<p>If you need fifty variations of a price offer by tonight, use a generator. If you need people to stop and look, talk to us.</p>
<h2>How it works</h2>
<ol>
<li><strong>Tell Lu what you sell.</strong> Lu is our AI producer. The first idea is free, by chat or by voice.</li>
<li><strong>Send the brief.</strong> The studio reads it and replies with a quote.</li>
<li><strong>Agree the idea.</strong> We change it with you until it is right.</li>
<li><strong>We make the film.</strong> Once the idea is locked it usually takes days, not months.</li>
</ol>
<h2>What does an AI video ad cost?</h2>
<p>We price each film after reading the brief. Four things move the price: how long the film is, how many scenes it has, whether it needs a voice-over, and how many shapes and versions you want. One short film with one scene is the simplest place to start.</p>
<h2>Being straight about AI</h2>
<p>We say our films are made with AI. We don't invent customers, reviews or results, and we don't make ads that mislead people. If your product has to look exactly right, send us real photos or footage and we will work from those.</p>
<p>Selling a physical product? See <a href="/product-video-ads">product video ads for online stores</a>. Running a business nearby? See <a href="/edmonton-video-ads">video ads for Edmonton businesses</a>.</p>` },

  { path: '/product-video-ads', updated: '2026-12-28', crumb: 'Product video ads', title: 'Product Video Ads for Online Stores | Adillu',
    h1: 'Product video ads that make people want the thing',
    description: 'Short product video ads for online stores and consumer brands. One product, one impossible moment and a clear look at what you sell.',
    lead: 'A product video ad has a few seconds to answer one question: why would I want this? We answer it with a picture nobody has seen before, and your product in the middle of it.',
    body: `<p><button class="btn yellow big" type="button" data-talk>Get an idea for my product</button></p>
<h2>Start with one thing your product does</h2>
<p>Most product ads list features. People remember one. Before anything is made, we choose the single thing that would make someone buy and ask what it would look like if it were impossibly true.</p>
<div class="table"><table>
<thead><tr><th scope="col">What you sell</th><th scope="col">The one thing</th><th scope="col">An impossible moment</th></tr></thead>
<tbody>
<tr><th scope="row">Candles</th><td>It makes a room calm</td><td>The match is lit and the traffic outside freezes in mid-air</td></tr>
<tr><th scope="row">Running shoes</th><td>They feel light</td><td>The runner stops, and the shoes float up to the knee before settling</td></tr>
<tr><th scope="row">Hot sauce</th><td>It is properly hot</td><td>One drop lands on the table and the snow outside melts</td></tr>
<tr><th scope="row">A mattress</th><td>You sleep deeply</td><td>The bed sinks slowly through a quiet sea, and nobody wakes</td></tr>
</tbody></table></div>
<h2>Two product ads, taken apart</h2>
${cards(all.filter(f => ['cartoon', 'world'].includes(f.id)))}
<h2>What we need from you</h2>
<ul>
<li>A link to the product, or a few clear photos of it from different sides</li>
<li>Your logo and colours</li>
<li>The reason customers give when they buy it again</li>
<li>Where the ad will run, so we make it in the right shape</li>
</ul>
<h2>Where product video ads run</h2>
<ul>
<li><strong>Instagram, Facebook, TikTok and YouTube Shorts:</strong> vertical, with the product visible early and a story that works on mute.</li>
<li><strong>YouTube and your homepage:</strong> wide, with a little more room for the story.</li>
<li><strong>Your product page:</strong> a short loop next to the photos, showing the thing in use.</li>
</ul>
<h2>Questions people ask</h2>
<h3>Do I have to send you the product?</h3>
<p>Usually photos are enough. If the exact texture or fit matters, we will ask for footage of the real thing.</p>
<h3>Can one film become several ads?</h3>
<p>Yes. Different openings, lengths and shapes can come from one idea. Say so in the brief, because it is easier to plan at the start.</p>
<h3>Will it look like my real product?</h3>
<p>That is the first thing we check, and you see it before it is finished. An ad that shows something you don't sell only earns you refunds.</p>
<p>New to this? Start with <a href="/guides/video-ad-hooks">how to write a video ad hook</a>, or see <a href="/ai-video-ads">how the studio works</a>.</p>` },

  { path: '/edmonton-video-ads', updated: '2026-12-28', crumb: 'Edmonton video ads', title: 'Edmonton Video Ads | AI Video Ad Studio | Adillu',
    h1: 'Video ads for Edmonton businesses, without a film crew',
    description: 'Adillu is an AI video ad studio based in Edmonton, Alberta. Short video ads for local businesses and online brands, with a free first idea.',
    lead: 'Adillu is an AI video ad studio based in Edmonton. We make short ads for local businesses and online brands around one impossible moment, so there is no shoot to book and no shop to close for the day.',
    body: `<p><button class="btn yellow big" type="button" data-talk="I have a business in Edmonton and I need an ad.">Get a free idea for my business</button></p>
<h2>What an impossible moment looks like here</h2>
<p>A local ad has one advantage a national one doesn't: everyone watching knows the place. You can use the cold, the light and the length of the winter as part of the joke. A few starting points:</p>
<div class="table"><table>
<thead><tr><th scope="col">Business</th><th scope="col">What people buy</th><th scope="col">An impossible moment</th></tr></thead>
<tbody>
<tr><th scope="row">Furnace repair</th><td>A warm house, tonight</td><td>The technician turns one screw and the frost on the window runs backwards</td></tr>
<tr><th scope="row">Restaurant or café</th><td>A reason to go out in January</td><td>A lid comes off a bowl of soup and the snow on the street melts in a perfect circle</td></tr>
<tr><th scope="row">Landscaping</th><td>A yard ready for a short summer</td><td>A roll of lawn is thrown across the snow and lands as July</td></tr>
<tr><th scope="row">Car detailing</th><td>No more road salt</td><td>One wipe, and a whole winter slides off the car in a single sheet</td></tr>
<tr><th scope="row">Gym</th><td>Energy in the dark months</td><td>Someone starts to run at six in the morning and the sun comes up to keep pace</td></tr>
</tbody></table></div>
<p>These are examples. Yours starts with what your own customers say about you.</p>
<h2>When we are the right choice, and when we aren't</h2>
<ul>
<li><strong>Choose us</strong> when you need a short ad that makes people stop, for social media, YouTube or your website.</li>
<li><strong>Choose us</strong> when the idea could never be filmed for real, or would cost far too much to try.</li>
<li><strong>Hire a camera crew</strong> when you need your real staff, a customer interview, an event or a tour of your building. AI shouldn't invent those.</li>
</ul>
<h2>See the work</h2>
${cards(all)}
<p>These are concept films we made to show how we think. They weren't commissioned, and we don't pretend they were.</p>
<h2>How it works</h2>
<ol>
<li><strong>Tell Lu about your business.</strong> Lu is our AI producer, on this site by chat or voice, day or night.</li>
<li><strong>Send a short brief.</strong> What you sell, who buys it and where the ad will run.</li>
<li><strong>Get a quote.</strong> Every film is priced after we read the brief.</li>
<li><strong>Agree the idea, then we make it.</strong> Once the idea is locked it usually takes days, not months.</li>
</ol>
<h2>Questions from local businesses</h2>
<h3>Do you only work with companies in Edmonton?</h3>
<p>No. We are based here and work online, so the steps are the same if you are in Calgary, Toronto or anywhere else.</p>
<h3>Can the ad show my real shop or product?</h3>
<p>Yes, if you send clear photos or footage. If the exact look matters, we will work from those.</p>
<h3>I have never run a video ad. Where do I start?</h3>
<p>Start with one short film for one offer. Read <a href="/guides/video-ad-hooks">how to write a video ad hook</a> first, or see <a href="/ai-video-ads">what is included in an AI video ad</a>.</p>` },

  { path: '/guides/video-ad-hooks', updated: '2026-12-28', crumb: 'Video ad hooks', article: true, title: 'Video Ad Hooks: 5 Openings That Stop the Scroll | Adillu',
    h1: 'Video ad hooks: five openings that stop the scroll',
    description: 'Five video ad hooks with film examples you can watch, a one-sentence test for your own idea, and the mistakes that make people scroll past.',
    lead: 'A hook is the first second or two of an ad: the part that makes someone stop. It doesn\'t need to be loud. It needs to open a question that only the rest of the film can answer.',
    body: `<h2>The one-sentence test</h2>
<p>Finish this sentence: <em>“It's the ad where…”</em> If you can do it in ten words, and the product is in those words, you have a hook. “It's the ad where a phone hands you your shopping” passes. “It's the ad where a brand shows its passion for quality” does not.</p>
<h2>1. Break one rule of the real world</h2>
<p>Keep everything normal except one thing. In our <a href="${filmPages.shop && films.find(f => f.id === 'shop').page}">online shopping ad</a>, the shopper, the trolley and the bags are all ordinary. A hand coming out of a phone is not. If everything is strange, nothing is.</p>
${still('shop', 'still-shop', 'A shopper in a trolley takes a bag from a hand that reaches out of a giant phone')}
<h2>2. Hide the size of things</h2>
<p>Show the product so close that people mistake it for something else, then reveal it. The dunes in our <a href="${films.find(f => f.id === 'world').page}">protein powder ad</a> are a desert until a giant spoon arrives. The surprise and the product are the same picture.</p>
<h2>3. Start with a small disaster</h2>
<p>Something tips over, spills or goes wrong, and people wait to see how it ends. A duck knocks over a can of paint in our <a href="${films.find(f => f.id === 'duck').page}">animated logo ad</a>, and the mess becomes the name of the brand.</p>
${still('duck', 'still-duck-v2', 'A white duck with paint on its feet beside a tipped-over can of red paint')}
<h2>4. Open on a face that already feels it</h2>
<p>We look at faces first. Begin with the reaction and let people wonder what caused it. Our <a href="${films.find(f => f.id === 'cartoon').page}">potato chips ad</a> opens on pure excitement, and the reason is in her hand.</p>
<h2>5. Finish the action first</h2>
<p>Show the result in the first second, then go back to how it happened. This suits cleaning, beauty, repair and food, where the “after” is the reason to buy.</p>
<h2>Four things that make people scroll past</h2>
<ul>
<li><strong>Opening on the logo.</strong> People don't yet have a reason to care whose ad it is.</li>
<li><strong>A slow, pretty first shot.</strong> Beautiful is not a question.</li>
<li><strong>A trick that has nothing to do with the product.</strong> People remember the trick and forget you.</li>
<li><strong>Needing the sound on.</strong> Watch your first three seconds on mute. If you are lost, so is everyone else.</li>
</ul>
<h2>Try it on your own product</h2>
<ol>
<li>Write down the one thing people buy it for.</li>
<li>Ask what that would look like if it were impossibly true.</li>
<li>Remove everything from the scene that isn't the product, the person or the impossible thing.</li>
<li>Say it with “It's the ad where…”. If a friend repeats it correctly an hour later, make it.</li>
</ol>
<p>Stuck on step two? That is the part we do all day. <button class="link" type="button" data-talk>Ask Lu for an idea</button>, or watch <a href="/films">all our films</a>.</p>` }
];

const foot = `<footer>
  <p class="foot-q">Questions? <button class="link" type="button" data-talk>Talk to Lu</button>, our AI producer.</p>
  <div class="foot-cols">
    <div>
      <a href="/ai-video-ads">AI video ads</a>
      <a href="/product-video-ads">Product video ads</a>
      <a href="/edmonton-video-ads">Edmonton video ads</a>
      <a href="/guides/video-ad-hooks">Video ad hooks</a>
    </div>
    <div>
      <a href="/films">All films</a>
${all.map(f => `      <a href="${f.page}">${esc(f.link)}</a>`).join('\n')}
    </div>
    <div>
      <a href="/#reasons">How it works</a>
      <a href="/#faq">FAQ</a>
      <a href="/#start">Start a brief</a>
    </div>
    <div>
      <a href="/privacy">Privacy</a>
      <span>© 2026 Adillu</span>
    </div>
  </div>
  <p class="foot-legal">Adillu means ads and illusions. Based in Edmonton, Canada. The films shown are original concept films made with AI tools and human direction. No brand commissioned them.</p>
</footer>`;

function html(p) {
  const url = site + p.path, trail = [['Adillu', '/'], ...(p.film ? [['Films', '/films']] : []), [p.crumb, p.path]];
  const image = `${site}/media/${p.film ? mediaOf(p.film) : 'share'}.jpg`;
  const data = p.missing ? [] : [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, to], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + to })) }];
  if (p.film) data.push({ '@context': 'https://schema.org', '@type': 'VideoObject', name: p.h1, description: p.description, thumbnailUrl: [image], uploadDate: p.film.since || '2026-12-28T19:24:22-05:00', duration: `PT${p.film.seconds}S`, contentUrl: `${site}/media/${mediaOf(p.film)}.mp4`, creator: org });
  if (p.article) data.push({ '@context': 'https://schema.org', '@type': 'Article', headline: p.h1, description: p.description, image: [image], datePublished: '2026-12-28', dateModified: p.updated, author: org, publisher: org, mainEntityOfPage: url });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="theme-color" content="#000000">
${p.missing ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="max-image-preview:large, max-video-preview:-1">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Adillu">
<meta property="og:type" content="${p.article ? 'article' : 'website'}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:image" content="${image}">
<meta name="twitter:card" content="summary_large_image">`}
<link rel="icon" href="/icon-192.png?v=2" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
<link rel="preload" href="/fonts/outfit.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<link rel="stylesheet" href="/css/pages.css">
<script type="module" src="/js/pages.js"></script>
${data.map(ld).join('\n')}
</head>
<body>
<!-- Written by tools/pages.mjs. Change the words there, not here. -->
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="logo" href="/" aria-label="Adillu home"><span>adi</span><i></i><i></i><span>u</span></a>
  <nav aria-label="Main">
    <a href="/films">Films</a>
    <a href="/ai-video-ads">AI video ads</a>
    <a href="/product-video-ads">Product ads</a>
  </nav>
  <div class="top-actions"><button class="btn yellow top-btn" type="button" data-talk>Get my idea</button></div>
</header>
<main id="main" class="words${p.film ? ' watch' : ''}">
${p.missing ? '' : `  <nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, to], i) => `<li>${i === trail.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${to}">${esc(name)}</a>`}</li>`).join('')}</ol></nav>
`}  <h1>${esc(p.h1)}</h1>
${p.film ? `  <video controls playsinline preload="metadata" width="1280" height="720" poster="/media/${mediaOf(p.film)}.jpg" src="/media/${mediaOf(p.film)}.mp4" aria-label="${esc(p.film.alt)}"></video>
  <p class="facts">Concept film by Adillu · ${p.film.seconds} seconds · Sound on · Made with AI tools and human direction</p>` : `  <p class="lead">${esc(p.lead)}</p>`}
${p.body}
${p.film ? `<p><button class="btn yellow big" type="button" data-talk="I want something like your ${esc(p.film.link.toLowerCase())}.">I want one like this</button></p>
<h2>More films</h2>
${cards(all.filter(f => f.id !== p.film.id))}` : ''}
</main>
${p.missing ? '' : `<section class="join" aria-labelledby="join-title">
  <p class="eyebrow">Ready when you are</p>
  <h2 id="join-title">What would yours be?</h2>
  <p class="sub">Tell Lu what you sell. Your first impossible moment is free.</p>
  <form class="hero-form" data-ask>
    <label class="sr-only" for="join-sell">What do you sell?</label>
    <div class="hero-field">
      <input id="join-sell" name="sell" maxlength="300" autocomplete="off" placeholder="What do you sell?" required>
      <button class="btn yellow hero-btn" type="submit">Get my idea <span aria-hidden="true">›</span></button>
    </div>
  </form>
</section>
`}${foot}
</body>
</html>
`;
}
const save = (path, text) => { const f = join(pub, path); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, text); };
for (const f of all) pages.push({ path: f.page, updated: f.updated, crumb: f.link, title: `${f.title} | Adillu`, h1: f.h1, description: f.description, body: f.body, film: f });
for (const p of pages) save(`${p.path}.html`, html(p));
save('404.html', html({ missing: true, path: '/404', title: 'Page not found | Adillu', h1: 'That page did a vanishing act.', description: 'This page does not exist.', lead: 'The page you wanted isn\'t here. The films are.', body: cards(all, 'h2') }));

const listed = [{ path: '/', updated: '2026-12-29' }, ...pages, { path: '/privacy', updated: '2026-12-28' }];
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map(p => `  <url><loc>${site}${p.path}</loc><lastmod>${p.updated}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log(`${pages.length} pages, 404 and sitemap written`);
