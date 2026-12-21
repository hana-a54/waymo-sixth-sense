# Waymo Sixth Sense

A concept operations layer for autonomous ride-hail fleets in the Austin metro area — routing that anticipates congestion the way a human driver does, a corridor scorecard, a staging optimizer, and a live fleet-coordination simulation that keeps vehicles positioned where demand actually is.

**Live demo:** https://hana-a54.github.io/waymo-sixth-sense/sixth-sense.html

This is an independent portfolio/concept project. It is not affiliated with, endorsed by, or built on any non-public data from Waymo, Uber, or the City of Austin.

## What it does

- **Context** — grounds the whole project in Austin's real transit system: Capital Metro's actual MetroRapid corridors and ridership, Project Connect's rail timeline, peer-reviewed research on whether ride-hail helps or hurts transit ridership, the empty-miles/VMT problem in robotaxi deadheading, and where Austin's own transit-access gaps are. Sourced from public data, not modeled — see the citations at the bottom of that tab. One finding from this research pass directly corrected the corridor model: the original "preferred" downtown route sat on CapMetro's dedicated transit-priority bus lanes, which is now fixed in the Route scores tab.
- **Anticipation rulebook** — 16 rules across five families (queue anticipation, curb & access, positioning & staging, energy discipline, transit awareness), each written as a human instinct, a measurable machine trigger, an action, and a sensor-degraded fallback.
- **Route scores** — 16 real Austin street segments scored on a six-term Segment Efficiency Index (volatility, pedestrian conflict, signal delay, curb deficit, energy cost, turn exposure), computed rather than hand-labeled.
- **Energy model** — accounts for the fact that Waymo's Austin fleet is electric (Jaguar I-PACE): propulsion drag plus a per-second sensor/compute/climate overhead term, which puts the fleet's cheapest mile at 30–35 mph rather than on the freeway or in gridlock.
- **Staging optimizer** — ranks legal waiting positions by a Staging Position Score (local demand, reachability, deadhead cost, curb quality, event bonus) across time-of-day, season, and event context.
- **Live simulation** — a running (~1.5s tick) simulation of fleet-to-fleet coordination: 48 simulated vehicles report position, a coordinator computes per-zone coverage targets from live demand, matches the nearest surplus vehicle to each deficit, and explicitly avoids double-dispatching a zone that already has a vehicle en route. Includes a live public-conditions report form that shifts coverage targets in real time.
- **Integration** — message schemas (`RouteAdvisory`, `StagingDirective`, `CoverageDirective`) and a table mapping every synthetic input to the real production data source that would replace it.

## What's real vs. simulated

The routing rules, the corridor scoring formula, the energy model, and the fleet-coordination algorithm are all genuinely computed from the stated logic in the page — nothing is faked or hardcoded per scenario (the "South Congress needs 4+ free cars" example, for instance, falls out of the general coverage-target formula, not a special case for that street).

What isn't real: no external telemetry from Waymo, Uber, or the City of Austin backs any of it — that data isn't public at this granularity. The Live simulation tab's 48 vehicles are a simulated fleet running entirely in your browser, and the public condition reports are stored per-browser (not shared across viewers) — both are clearly labeled as such on the page, with the Integration tab spelling out the production architecture each would map onto.

## Testing

`test.js` checks the Live simulation's dispatch logic. It runs 500 simulation cycles for each of the six time blocks (3,000 total) and checks three rules after every cycle:

1. **Fleet integrity:** the fleet always has exactly 48 vehicles.
2. **No over-dispatch:** no zone is sent more vehicles than its coverage target needs.
3. **No over-draining:** no zone gives away vehicles below its own coverage target.

To run it, open `sixth-sense.html` in Chrome, open DevTools (F12), and paste `test.js` into the Console. It prints a results table and `PASS` or `FAIL` with the first failing case.

**Bug it caught.** The coordinator built its pool of surplus vehicles once per cycle and never re-checked it, so it could send away more cars than a zone had to spare. The zone then fell below target and pulled cars back on the next cycle. Before the fix: 1,021 over-draining violations and 4,324 dispatches across 3,000 cycles. After a one-line fix in `tick()`: 0 violations on all three checks and 1,955 dispatches, about 55% fewer repositioning trips.

## Running it

Single self-contained file, no build step:

```
sixth-sense.html
```

Open it directly in a browser, or serve the folder with any static file server.

## Stack

Vanilla HTML/CSS/JS, inline SVG for all charts and maps, no dependencies or build tooling.
