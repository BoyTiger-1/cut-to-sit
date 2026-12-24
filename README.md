# Cut to Sit

Trousers cut for people who use a wheelchair, from five measurements taken sitting down and a home printer.

![The home page: a dressmaker's dummy sitting in a wheelchair on a denim ground](docs/01-home.png)

Ordinary trousers are drafted for standing. Sit in them all day and the back slides down while the front bunches up. Cut to Sit measures the seated body, drafts a pattern for it, tries it on in a cloth simulation, prints it full size, plans the cloth and lists what to buy, walks you through sewing, and corrects the next version from how the first one wore. It can also repair a pair you already own.

It's a static site. No account, no server, nothing uploaded, and it works offline after the first visit.

**No pair has been sewn or worn yet.** Every fit result here comes from a simulation.

## Run it

```
cd app
npm install
npm run build
npm run preview
```

Open http://localhost:5137/ (Node 22.15 or newer). See [RUN.md](RUN.md) for tests and for rebuilding the data.

## How well it does

| Check | Result |
| --- | --- |
| Back slip after sitting, 260 bodies, middle value | 4.08 cm in a shop pair, 2.63 cm in the seated cut |
| Bodies where the seated cut slipped less | 237 of 260 |
| Hip size when nobody typed it, 601 unseen people | 1.4 cm off (4.7 cm if you guess the average) |
| Ranges meant to hold the truth 80% of the time | held it 79 to 83% |
| Inches typed as centimetres | caught 100% |
| Tape 5 cm out | caught 38% |
| False alarms on good numbers | 3% |
| Change in back length when simulation settings change, 10 bodies | 7.6 to 8.2 cm |

The first formula is fitted on 188 of the 260 bodies and checked on 63 others. Its typical miss at the back is 0.9 cm, against 2.67 cm for giving everybody the average cut. On the device, the solver then refines it.

## Known limits

- The body data is of US soldiers aged 17 and up, who could stand. We know of no open data like it for wheelchair users.
- Children, curved spines, tilted pelvises, casts and braces are not modelled. Neither are cushions, straps or hoists.
- The front waistband rides up about 5 cm in either cut in the simulation. Expect to trim it at the first fitting.
- The solver takes less from the front than the one published fitting we found (1.9 cm against 7.5 cm).
- It can't say whether a seam is safe for skin without feeling.

## What is where

- `app/src/core` body model, drafting, cloth simulation, solver, layout, PDF
- `app/src/pages`, `app/src/ui` the pages, the 3D stage, the materials
- `app/scripts` the validation runs
- `pipeline` turns the raw survey into `data/bodies.csv`
- `docs` product, business and first-run notes, screenshots

## Credits

- Body data: [ANSUR II](https://www.openlab.psu.edu/ansur2/), US Army, 2012, approved for public release, distribution unlimited.
- Seated hip growth: Rudolf and others 2021, *Materials* 14, 5124, [CC BY 4.0](https://doi.org/10.3390/ma14185124).
- Published fitting used for comparison: [Twig & Tale](https://www.twigandtale.com/blogs/twig-and-tale-blog/front-and-back-rise-adjustments-for-pants-for-full-time-wheelchair-users-rainhaven-shore-fernway-cove-coastal).
- Fonts: Caprasimo and Instrument Sans, SIL Open Font License. 3D: three.js, MIT.

Code: [MIT](LICENSE).
