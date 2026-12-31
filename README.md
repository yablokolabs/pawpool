# PawPool: fund the wait, together

Rescued pets eat and need a vet while they wait for a home. PawPool forecasts what that wait will cost and lets one shared fund pay for it week by week.

Live demo: https://yablokolabs.github.io/pawpool/

Video (2 min 35 s): https://www.youtube.com/watch?v=D63epb46erE

An entry for the PetFinder.my "AI Fur Good" hackathon on Kaggle.

**This is a demo.** The pets and rescuers are made up and no real money moves.

## How it works

![A model trained once on Kaggle runs in the visitor's browser. It turns each listing into a care bill, the bills add up to one pool target that people give towards, and a public ledger pays for the days pets really wait.](docs/architecture.png)

1. **Forecast.** A small model reads a listing and gives the chance that the pet goes home in each of five windows, up to 100 days. Published Malaysian prices turn those days into ringgit.
2. **Pool.** One pet's wait is hard to predict. Many pets added together are not. All forecasts go into one target, with a safety buffer that shrinks as the pool grows.
3. **Pay weekly.** Rescuers are paid for days the pet really waited, never for the forecast. Making a pet look needier wins nothing.
4. **Pass it on.** When a pet goes home, its new family is asked once to cover part of the next wait.

## Languages

Every page has an English / Bahasa Melayu switch at the top. Add `?lang=ms` to the address to open the site in Malay, or `lang="ms"` to the listing card. The Malay text is a first version and has not yet been read by a native speaker. Corrections are welcome in `ms.js`.

## Run it

There is no build step and no server code. Serve the folder with any static file server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Files

| File | What it does |
|---|---|
| `engine.js` | Every calculation: forecast, care bill, pool target, ledger, photo check |
| `app.js`, `index.html`, `style.css` | The site |
| `widget.js`, `embed.html` | A card any listing page can add with two lines of code |
| `i18n.js`, `ms.js` | The language switch and the Malay text |
| `pets.js` | The made-up pets, with original drawings |
| `data/model.json` | The trained model, about 13 KB |
| `data/metrics.json` | Test results shown on the "How it works" page |
| `docs/` | The diagram above and its source |
| `notebook/` | The training notebook, which also runs on Kaggle |
| `test/` | Checks, including that the site and the notebook give the same forecasts |

## Test it

```
node --test
```

## Train it again

Run the notebook on Kaggle with the hackathon data attached. It writes `model.json`, `metrics.json` and `reference.json`. Copy the first two to `data/` and the third to `test/`.

The competition data is not in this repository, because its rules do not allow passing it on.

## What is simulated

Payments, sponsors, other givers, weekly photo check-ins and the passing of time. The forecast, the pool target, the ledger and the photo fingerprint are real code running in your browser.

## Limits

- The listings behind the model are several years old, so waits may differ today.
- The data stops at 100 days. A pet that waits longer goes to a person for review.
- For one pet the forecast is often off by weeks. That is why the money is pooled.

## Licence and credits

Code: MIT, see `LICENSE.txt`. Text: CC BY 4.0. The model was trained on listing data provided by PetFinder.my for the hackathon. PawPool is independent and not a PetFinder.my service. The font is Plus Jakarta Sans, under the SIL Open Font License (`assets/fonts/OFL.txt`). The diagram follows the rules of [diagram-design](https://github.com/cathrynlavery/diagram-design). PawPool is made by [Yabloko Labs](https://yablokolabs.com).
