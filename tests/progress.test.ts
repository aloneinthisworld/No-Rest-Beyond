import { describe, expect, it } from 'vitest';
import { checklist, readDone, readSteps, summary } from '../tools/progress.mjs';

const PLAN = `# Phase 1

### [ ] 001. Light the lamp

**Tool:** You · **Time:** 20 min · **Day:** 1

- A detail line

### [ ] 002. Sweep the floor

**Tool:** Claude Code + ElevenLabs · **Time:** 25 min · **Day:** 1

### [ ] 003. Open the window

**Tool:** ChatGPT · **Time:** 10 min · **Day:** 1
`;

describe('progress tracker', () => {
  it('reads number, name, tool and minutes of every step', () => {
    expect(readSteps(PLAN)).toEqual([
      { number: 1, name: 'Light the lamp', tool: 'You', time: '20 min' },
      { number: 2, name: 'Sweep the floor', tool: 'Claude Code + ElevenLabs', time: '25 min' },
      { number: 3, name: 'Open the window', tool: 'ChatGPT', time: '10 min' },
    ]);
  });

  it('says how many are done, what is next and what was skipped', () => {
    expect(summary(readDone('# note 9\n2'), readSteps(PLAN))).toBe(
      '1 of 500 steps are done.\n' +
        'Next: 003. Open the window (ChatGPT, 10 min)\n' +
        'Still open from before:\n' +
        '  001. Light the lamp (You, 20 min)',
    );
  });

  it('works with numbers only when the private names are not there', () => {
    expect(summary(readDone('1 2'), [])).toBe('2 of 500 steps are done.\nNext: 003');
  });

  it('ticks only the finished steps in the checklist', () => {
    const text = checklist(readDone('1'), readSteps(PLAN));
    expect(text).toContain('- [x] 001. Light the lamp');
    expect(text).toContain('- [ ] 002. Sweep the floor');
  });

  it('refuses a wrong number', () => {
    expect(() => readDone('1 501')).toThrow('501');
    expect(() => readDone('1 two')).toThrow('two');
  });
});
