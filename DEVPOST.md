# Cut to Sit

Tagline: Trousers cut for people who use a wheelchair, from five measurements taken sitting down and a home printer.

## Inspiration

Trousers are drafted for someone standing up. Sit down in them all day and the back slides down, the front bunches in the lap, and the legs end above the ankle.

The World Health Organization estimates that [80 million people need a wheelchair](https://www.who.int/news-room/fact-sheets/detail/assistive-technology). Sewing guides do explain how to change a pattern for sitting. Most of them begin with a pattern you already have, and then ask for measurements that are hard to take in a chair, like all the way round the hips. We looked for a free tool that starts from the seated body instead, checks the measurements, and shows the fit before any cloth is cut. We didn't find one.

The rules of this event also mention self-measurement and reducing measurement-related waste. That turned out to be the same problem. One wrong number spoils two metres of cloth.

## What it does

You take five measurements, all of them sitting down. The app asks for whichever one would help most next and works out the ones you can't reach.

- **People.** A rail with a hanger for each person, for a family or a sewing group. Lists come in from a spreadsheet, or send a link so someone can measure themselves.
- **Measure.** Slide a tape on the screen or type. If a number looks like inches, or doesn't fit with the others, it says so.
- **Try on.** The app sews a shop pair and a seated pair in the computer, puts both on a body with those measurements, and sits it down. You watch the back slip, then watch the recut one.
- **Pattern.** Full-size paper pieces with seams and hems added, for A4, US Letter, a copy shop or a cutting machine. Side zips, a zip inside the leg, pockets on the thigh, or one shorter leg.
- **Cloth.** How much to buy, with every piece laid out. It also tells you whether that old curtain is big enough. A shopping list beside the layout adds the elastic, zips and thread each pattern needs, and it prints with the layout or copies into a message. With a screen reader, the layout is read out as a list: each piece, its size, and where it sits on the cloth.
- **Sew.** Nine steps, each drawn from your own pieces.
- **Wear.** After an hour in the chair, say what is still wrong and get version two. A calendar reminder says when to measure again, and a one-page fitting record prints for a tailor or therapist.
- **Fix a pair.** For trousers you already own: a printed wedge for the back and a fold for the front.

It works offline after the first visit. Nothing you type leaves the device.

## How we built it

It's a static site in plain JavaScript, with three.js for the 3D and Vite for the build. There is no server and no account.

**Measurements.** The body data is ANSUR II, a public US Army survey of 6,068 people. We fitted two overlapping bell curves to 4,866 of them. Given any few measurements and a guess at how wobbly your tape is, the model gives the rest, with a range. It also works out which question would remove the most doubt from the pattern.

**Cloth.** The try-on is a position-based cloth simulation written for this project. The body stands up, sits, leans and settles, and the trousers are pulled along. A solver then changes the back seam, front seam and leg length until the waistband comes to rest where it should.

**Speed.** We ran that solver on 260 bodies and fitted a small formula to the answers. That gives an instant first cut. On your phone the solver then finishes the job for your body.

**Cloth layout.** Pieces become rows of bits, so testing whether two overlap is quick, and the app keeps rearranging them for a couple of seconds.

The PDF writer, the embroidered lettering, the denim and the wood are all made in code. There are no image files.

## Challenges we ran into

The first trousers fell off. Then they bunched up at the knees. Then the seat of the chair scooped them up from below. Cloth simulations fail in funny ways, and each one meant going back to what the waistband was really holding on to.

Our early results were also too good. The "shop" pair we compared against had been drafted with a crotch that was too short, so it was easy to beat. We redrafted it to properly fit a standing body and ran everything again.

## Accomplishments that we're proud of

On 260 body shapes, sitting down pulled the back of a shop pair 4.08 cm low, taking the middle body. The seated cut slipped 2.63 cm. It did better on 237 of the 260 and no better on 23.

On 601 people the model had never seen, five measurements in our order left as little doubt as eight taken from the waist down. A hip measurement nobody typed was off by 1.4 cm for the middle person. Guessing the average hip is off by 4.7 cm.

If someone types inches as centimetres, the check caught it every time in that test. If the tape is just 5 cm out, it caught 38%.

## What we learned

All of that is a computer testing itself. **Nobody has sewn or worn a pair yet**, and the app says so on its first page.

The only real comparison we found is one pattern company's fitting for a full-time wheelchair user. The back was 5 cm low and the front 7.5 cm high. Our middle body gives 4.1 and 5.5. The size is similar, but it's one person. They also cut far more from the front than our solver does, so the app tells you to expect trimming there.

The people in the data were soldiers who could stand. There is no open data like it for wheelchair users. Children, curved spines and braces are not covered.

## What's next for Cut to Sit

Sew pairs with people who use wheelchairs, and pay them for their time. Measure the slip with a real tape. If the simulation is wrong, those numbers replace it. After that: skirts and shorts, more languages, and more body data if a group is willing to share it openly.

## Built with

JavaScript, three.js, Vite, Web Workers, Service Worker, SVG, PDF, Python (data cleaning), Playwright, ANSUR II open data
