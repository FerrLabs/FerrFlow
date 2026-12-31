export const START_DELAY_MS = 300;

export interface RaceTimings {
  readonly ferrflowMs: number;
  readonly competitorMs: number;
}

export interface RaceState {
  readonly ferrflowDone: boolean;
  readonly competitorMs: number;
  readonly finished: boolean;
}

export const IDLE_STATE: RaceState = {
  ferrflowDone: false,
  competitorMs: 0,
  finished: false,
};

export function finalState(timings: RaceTimings): RaceState {
  return { ferrflowDone: true, competitorMs: timings.competitorMs, finished: true };
}

export class RaceSequence {
  private readonly timings: RaceTimings;
  private readonly emit: (state: RaceState) => void;
  private state: RaceState = IDLE_STATE;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private frame: number | undefined;

  constructor(timings: RaceTimings, emit: (state: RaceState) => void) {
    this.timings = timings;
    this.emit = emit;
  }

  start(): void {
    this.reset();
    this.timer = setTimeout(() => this.race(), START_DELAY_MS);
  }

  reset(): void {
    this.cancel();
    this.update(IDLE_STATE);
  }

  showFinal(): void {
    this.cancel();
    this.update(finalState(this.timings));
  }

  destroy(): void {
    this.cancel();
  }

  private race(): void {
    const { ferrflowMs, competitorMs } = this.timings;
    const startedAt = Date.now();
    this.timer = setTimeout(() => this.update({ ...this.state, ferrflowDone: true }), ferrflowMs);
    const tick = (): void => {
      const elapsed = Math.min(Date.now() - startedAt, competitorMs);
      const finished = elapsed >= competitorMs;
      this.update({ ...this.state, competitorMs: elapsed, finished });
      this.frame = finished ? undefined : requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private update(state: RaceState): void {
    this.state = state;
    this.emit(state);
  }

  private cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
  }
}
