// The seed's one quest. A seed picks exactly one of three: recover a relic,
// break a curse, or drive out a beast. Each quest names its object, the guardian
// that stands over it, the true clue the carved stone tells (which corrects the
// misleading sign at the trailhead), and the lines the end screen reports.

export const QUEST_KINDS = ['relic', 'curse', 'beast'];

const QUESTS = {
  relic: {
    kind: 'relic',
    name: 'Recover the Sunshard',
    short: 'Recover the Sunshard',
    objectName: 'the Sunshard',
    objectGlyph: '$',
    guardianKind: 'warden',
    guardianName: 'stone warden',
    objective: 'Take the Sunshard from the Summit Hollow and carry it back to the Trailhead.',
    sign: 'Old maps say the relic lies in the Old Shrine. The shrine-keeper disagrees.',
    clue: 'TRUE CLUE — the shrine holds only dust. The Sunshard sleeps at the Summit Hollow, region 9, past the dark tunnel. Bring the Ashen Blade.',
    needBlade: 'The Sunshard burns cold in your hand. Only the Ashen Blade can take it.',
    done: 'The Sunshard is yours. The mountain wakes behind you — get back to the Trailhead.',
    failed: 'the Sunshard still sleeps in the Summit Hollow, unrecovered.',
  },
  curse: {
    kind: 'curse',
    name: 'Break the Hollow Curse',
    short: 'Break the Hollow Curse',
    objectName: 'the Hollow Stone',
    objectGlyph: '$',
    guardianKind: 'warden',
    guardianName: 'hollow warden',
    objective: 'Cut the Hollow Stone at the Summit Hollow, then return to the Trailhead.',
    sign: 'Old maps say the curse sits in the Old Shrine. The shrine-keeper disagrees.',
    clue: 'TRUE CLUE — the shrine holds only dust. The Hollow Stone waits at the Summit Hollow, region 9, past the dark tunnel. Bring the Ashen Blade.',
    needBlade: 'The curse bites back at bare hands. Only the Ashen Blade can cut it.',
    done: 'The Hollow Stone splits. The curse lifts — and the mountain wakes behind you. Get back to the Trailhead.',
    failed: 'the Hollow Curse still hangs over the pass, unbroken.',
  },
  beast: {
    kind: 'beast',
    name: 'Drive Out the Gloommaw',
    short: 'Drive Out the Gloommaw',
    objectName: 'the Gloommaw',
    objectGlyph: '&',
    guardianKind: 'beast',
    guardianName: 'the Gloommaw',
    objective: 'Wound the Gloommaw at the Summit Hollow until it flees, then return to the Trailhead.',
    sign: 'Old maps say the beast dens in the Old Shrine. The shrine-keeper disagrees.',
    clue: 'TRUE CLUE — the shrine holds only dust. The Gloommaw dens at the Summit Hollow, region 9, past the dark tunnel. Bring the Ashen Blade.',
    needBlade: 'Your fists glance off its hide. Only the Ashen Blade can wound it.',
    done: 'The Gloommaw flees shrieking down the far slope. The mountain wakes behind you — get back to the Trailhead.',
    failed: 'the Gloommaw still dens in the Summit Hollow, undefeated.',
  },
};

/** The quest a seed sets: seed % 3, so every seed has exactly one. */
export function questForSeed(seed) {
  const kind = QUEST_KINDS[((seed % 3) + 3) % 3];
  return QUESTS[kind];
}
