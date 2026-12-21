/* Sixth Sense: Live Coverage dispatch test
 *
 * How to run:
 *   1. Open sixth-sense.html in Chrome.
 *   2. Press F12, open the Console tab, paste this whole file, press Enter.
 *      (If Chrome blocks the paste, type "allow pasting" first.)
 *
 * Runs 500 simulation ticks for each of the six time blocks (3,000 total)
 * and checks three rules after every tick:
 *   - fleetSizeErrors: the fleet always has exactly FLEET_SIZE vehicles
 *   - overSent:        no zone is sent more vehicles than its coverage target needs
 *   - overDrained:     no zone gives away vehicles below its own coverage target
 * Every column except ticks and dispatches should be 0.
 */
(() => {
  const wasRunning = liveRunning;
  stopLive();
  const origTimeBlock = liveTimeBlock;
  const results = {};
  let firstFailure = null;

  for (const blk of ['AM', 'MID', 'PM', 'EVE', 'LATE', 'WKD']) {
    window.liveTimeBlock = () => blk;
    initFleet();
    const r = { ticks: 0, dispatches: 0, fleetSizeErrors: 0, overSent: 0, overDrained: 0 };

    for (let t = 0; t < 500; t++) {
      const before = dispatchSeq;
      const { targets } = coverageTargets(blk);
      const avail = {}, enroute = {};
      ZONES.forEach(z => { avail[z.id] = 0; enroute[z.id] = 0; });
      FLEET.forEach(v => {
        if (v.status === 'available') avail[v.zone]++;
        else if (v.status === 'enroute') enroute[v.targetZone]++;
      });

      tick();

      const fresh = directiveLog.filter(d => d.id > before);
      r.ticks++;
      r.dispatches += dispatchSeq - before;
      if (FLEET.length !== FLEET_SIZE) r.fleetSizeErrors++;

      const sent = {}, got = {};
      fresh.forEach(d => {
        sent[d.from] = (sent[d.from] || 0) + 1;
        got[d.to] = (got[d.to] || 0) + 1;
      });
      for (const z in sent) {
        if (avail[z] - sent[z] < targets[z]) {
          r.overDrained++;
          if (!firstFailure) firstFailure = { rule: 'overDrained', block: blk, zone: z, available: avail[z], target: targets[z], sentAway: sent[z] };
        }
      }
      for (const z in got) {
        if (avail[z] + enroute[z] + got[z] > targets[z]) {
          r.overSent++;
          if (!firstFailure) firstFailure = { rule: 'overSent', block: blk, zone: z, available: avail[z], enroute: enroute[z], target: targets[z], received: got[z] };
        }
      }
    }
    results[blk] = r;
  }

  window.liveTimeBlock = origTimeBlock;
  initFleet();
  if (wasRunning) startLive();

  const failed = Object.values(results).some(r => r.fleetSizeErrors || r.overSent || r.overDrained);
  console.table(results);
  console.log(failed ? 'FAIL' : 'PASS: all rules held across 3,000 ticks', firstFailure || '');
  return { pass: !failed, results, firstFailure };
})();
