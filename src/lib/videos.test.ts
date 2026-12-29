import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOVES } from '../data/exercises';
import { MOVE_TEXT_EN } from '../data/en';

describe('move videos', () => {
  it('has a file for every clip, and every Chinese warning has its English', () => {
    for (const m of MOVES) {
      if (m.video) expect(existsSync(`public/videos/${m.video}.mp4`), m.video).toBe(true);
      expect(!!MOVE_TEXT_EN[m.id].videoNote, `move ${m.id}`).toBe(!!m.videoNote);
    }
  });
});
