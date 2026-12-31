import { strict as assert } from 'node:assert';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import {
  finalState,
  IDLE_STATE,
  RaceSequence,
  START_DELAY_MS,
  type RaceState,
} from './race-sequence.ts';

const TIMINGS = { ferrflowMs: 7, competitorMs: 2100 };
const FRAME_MS = 16;

const advance = (ms: number): void => {
  for (let elapsed = 0; elapsed < ms; elapsed++) mock.timers.tick(1);
};

const globals = globalThis as unknown as Record<string, unknown>;

describe('RaceSequence', () => {
  let states: RaceState[];
  let sequence: RaceSequence;

  const latest = (): RaceState => states.at(-1) ?? IDLE_STATE;

  beforeEach(() => {
    mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    globals['requestAnimationFrame'] = (callback: () => void) => setTimeout(callback, FRAME_MS);
    globals['cancelAnimationFrame'] = (handle: ReturnType<typeof setTimeout>) =>
      clearTimeout(handle);
    states = [];
    sequence = new RaceSequence(TIMINGS, (state) => states.push(state));
  });

  afterEach(() => {
    sequence.destroy();
    mock.timers.reset();
    delete globals['requestAnimationFrame'];
    delete globals['cancelAnimationFrame'];
  });

  it('marks ferrflow done once the start delay and its own time have elapsed', () => {
    sequence.start();
    advance(START_DELAY_MS + TIMINGS.ferrflowMs - 1);
    assert.equal(latest().ferrflowDone, false);
    advance(1);
    assert.equal(latest().ferrflowDone, true);
    assert.equal(latest().finished, false);
  });

  it('ends the competitor readout exactly on its time', () => {
    sequence.start();
    advance(START_DELAY_MS + TIMINGS.competitorMs - 1);
    assert.equal(latest().finished, false);
    assert.ok(latest().competitorMs < TIMINGS.competitorMs);
    advance(FRAME_MS);
    assert.equal(latest().competitorMs, TIMINGS.competitorMs);
    assert.equal(latest().finished, true);
  });

  it('stops emitting once the race is finished', () => {
    sequence.start();
    advance(START_DELAY_MS + TIMINGS.competitorMs + FRAME_MS);
    const emitted = states.length;
    advance(5000);
    assert.equal(states.length, emitted);
  });

  it('resets to idle and runs again from the start on replay', () => {
    sequence.start();
    advance(START_DELAY_MS + TIMINGS.competitorMs + FRAME_MS);
    assert.equal(latest().finished, true);
    sequence.start();
    assert.deepEqual(latest(), IDLE_STATE);
    advance(START_DELAY_MS + TIMINGS.ferrflowMs);
    assert.equal(latest().ferrflowDone, true);
    assert.equal(latest().finished, false);
    advance(TIMINGS.competitorMs - TIMINGS.ferrflowMs + FRAME_MS);
    assert.equal(latest().finished, true);
  });

  it('renders the final state immediately without timers', () => {
    sequence.showFinal();
    assert.deepEqual(latest(), finalState(TIMINGS));
    assert.deepEqual(latest(), {
      ferrflowDone: true,
      competitorMs: TIMINGS.competitorMs,
      finished: true,
    });
    const emitted = states.length;
    advance(5000);
    assert.equal(states.length, emitted);
  });

  it('clears pending timers and frames on destroy', () => {
    sequence.start();
    advance(START_DELAY_MS + 100);
    const emitted = states.length;
    sequence.destroy();
    advance(5000);
    assert.equal(states.length, emitted);
  });

  it('clears the start timer on destroy', () => {
    sequence.start();
    advance(START_DELAY_MS - 1);
    const emitted = states.length;
    sequence.destroy();
    advance(5000);
    assert.equal(states.length, emitted);
  });
});
