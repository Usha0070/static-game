// Checks every episode's data for the mistakes that would only show up mid-game:
// missing objectives, unknown enemy types, lost tapes, enemies the menu never explains.
import { describe, expect, it } from 'vitest';
import { EPISODES } from '../src/core/episode.js';
import { FOE, TYPES } from '../src/actors/types.js';

describe.each(Object.entries(EPISODES))('episode %s', (n, ep) => {
  it('has its menu and story text', () => {
    for (const k of ['name', 'card', 'goal']) expect(typeof ep[k], k).toBe('string');
    expect(ep.blurb.length).toBeGreaterThan(0);
    expect(ep.end.length).toBeGreaterThan(0);
    expect(ep.mlines.length).toBeGreaterThan(0);
    expect(ep.map).toHaveLength(2);
    if (+n > 1) expect(typeof ep.prev, 'a "Previously" recap').toBe('string');
  });

  it('has an objective for every stage, numbered from 1', () => {
    const stages = Object.keys(ep.obj).map(Number);
    expect(stages).toEqual(stages.map((_, i) => i + 1));
    for (const s of stages) {
      const [text, target] = ep.obj[s];
      expect(text.length).toBeGreaterThan(0);
      if (target !== null) expect(target.every(Number.isFinite)).toBe(true);
    }
    expect(ep.obj[ep.holdStage], 'holdStage is a real stage').toBeDefined();
    for (const s of Object.keys(ep.cfg)) expect(ep.obj[s], `cfg stage ${s}`).toBeDefined();
  });

  it('only spawns enemies that exist, and the menu explains each of them', () => {
    const spawned = new Set(Object.values(ep.cfg).flatMap((c) => c[2]));
    for (const t of spawned) {
      expect(TYPES[t], `type ${t}`).toBeDefined();
      expect(ep.foes, `menu lists ${t}`).toContain(t);
    }
    for (const t of ep.foes) expect(FOE[t], `description for ${t}`).toBeDefined();
  });

  it('places each of its three tapes exactly once', () => {
    expect(ep.tapes).toHaveLength(3);
    for (const [title, text] of ep.tapes) expect(title && text).toBeTruthy();
    const ids = ep.items.filter((i) => i.k === 'tape').map((i) => i.id);
    expect(ids.sort()).toEqual([0, 1, 2]);
    for (const it of ep.items) {
      expect(['tape', 'ammo', 'med']).toContain(it.k);
      expect(Number.isFinite(it.x) && Number.isFinite(it.z)).toBe(true);
    }
  });
});

it('every enemy type has a menu description', () => {
  expect(Object.keys(FOE).sort()).toEqual(Object.keys(TYPES).sort());
});
