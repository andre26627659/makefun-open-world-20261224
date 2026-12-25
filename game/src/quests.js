// Embermere Vale — the festival quest chain. Five linked tasks that pull
// the player across the whole valley: ruins, harbour, forest, grotto and
// back to the fountain, on foot, by scooter and by boat.

export const QUESTS = [
  {
    id: 'shard', title: 'Shard of the Spire',
    text: 'Recover the Ember Shard from the Ember Spire ruins, north of town.',
    x: 1780, y: 400, action: 'collect', item: 'Ember Shard', reward: 30,
    doneText: 'The shard hums warm in your pack. Elder Mira will want this lit at the harbour.',
  },
  {
    id: 'beacon', title: 'Light the Harbour Beacon',
    text: 'Carry the shard east over the Old Stone Bridge and light the Harbour Beacon.',
    x: 3120, y: 1020, action: 'interact', item: 'Beacon Flame', reward: 40,
    doneText: 'The beacon flares gold across Mirror Lake. The boats can find home tonight.',
  },
  {
    id: 'parcel', title: 'Parcel for Pinewood',
    text: 'Pick up the festival parcel at Market Square and deliver it to Pinewood Cabin.',
    x: 1460, y: 1900, action: 'collect', item: 'Festival Parcel', reward: 25,
    next: { x: 520, y: 980, text: 'Deliver the parcel to Bram at Pinewood Cabin, west through the pines.' },
    doneText: 'Bram grins and hangs a lantern over his door. One more errand for the festival.',
  },
  {
    id: 'crystal', title: 'Crystal for the Grotto',
    text: 'Fetch a singing crystal from the Crystal Grotto in the north-east.',
    x: 2820, y: 500, action: 'collect', item: 'Singing Crystal', reward: 40,
    doneText: 'The crystal chimes with every step. Back to Lantern Town for the festival!',
  },
  {
    id: 'festival', title: 'Festival of Lanterns',
    text: 'Return to the fountain in Lantern Town and ring in the festival.',
    x: 1650, y: 1760, action: 'interact', item: 'Festival Bell', reward: 100,
    doneText: 'Lanterns rise over the whole vale. Embermere is lit — free roam unlocked!',
  },
];

export class QuestLog {
  constructor() {
    this.stage = 0;          // index into QUESTS
    this.leg = 0;            // 0 = go to quest point, 1 = delivery leg
    this.finished = false;
    this.banner = '';
    this.bannerUntil = 0;
  }

  current() { return this.finished ? null : QUESTS[this.stage]; }

  objective() {
    const q = this.current();
    if (!q) return null;
    if (this.leg === 1 && q.next) return { x: q.next.x, y: q.next.y, text: q.next.text, title: q.title };
    return { x: q.x, y: q.y, text: q.text, title: q.title };
  }

  // Returns 'advance' | 'complete' | null when the player reaches the point.
  tryAdvance(player, now) {
    const q = this.current();
    if (!q) return null;
    const o = this.objective();
    const d = Math.hypot(player.x - o.x, player.y - o.y);
    if (d > 74) return null;
    if (this.leg === 0 && q.next) {
      this.leg = 1;
      this.banner = `Picked up: ${q.item}`;
      this.bannerUntil = now + 3.2;
      return 'advance';
    }
    this.banner = q.doneText;
    this.bannerUntil = now + 4.5;
    this.stage += 1;
    this.leg = 0;
    if (this.stage >= QUESTS.length) this.finished = true;
    return 'complete';
  }
}

export const COLLECTIBLES = (() => {
  const spots = [
    [1650, 1400], [1680, 1050], [1720, 720], [1250, 1620], [900, 1320],
    [1250, 1960], [2050, 1620], [2620, 1420], [3100, 1300], [2150, 400],
    [2500, 460], [540, 1450], [580, 1850], [2920, 620], [1460, 1760],
    [1840, 1760], [700, 900], [2300, 900], [1100, 900], [2000, 2100],
    [900, 2250], [3050, 1900], [1500, 600], [2100, 600],
  ];
  return spots.map(([x, y], i) => ({ x, y, kind: i % 6 === 5 ? 'shard' : 'coin', taken: false }));
})();
