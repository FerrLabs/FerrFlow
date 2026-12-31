import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  signal,
} from '@angular/core';
import { resolveLocale, withLocaleBase } from '@ferrlabs/ui-ng';
import { finalState, RaceSequence, type RaceState } from './race-sequence';
import type { SpeedBenchmark } from './speed-selection';
import { ferrflowBarPercent, formatMs, progressPercent, speedup } from './speed-race';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const START_WHEN_VISIBLE = 0.6;

const scaleX = (percent: number): string => `scaleX(${percent / 100})`;

@Component({
  selector: 'flr-speed-race',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './speed-race.component.html',
  styleUrls: ['./home-link.css', './speed-race.component.css'],
})
export class SpeedRaceComponent {
  readonly benchmark = input.required<SpeedBenchmark>();
  readonly runs = input.required<number>();

  private readonly locale = resolveLocale(inject(LOCALE_ID));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly live = signal<RaceState | undefined>(undefined);
  private sequence: RaceSequence | undefined;
  private observer: IntersectionObserver | undefined;
  private motionQuery: MediaQueryList | undefined;
  private readonly onMotionChange = (): void => {
    if (this.motionQuery?.matches) this.showReducedMotion();
  };

  protected readonly performanceHref = withLocaleBase(this.locale, '/performance/');
  protected readonly whyHref = withLocaleBase(this.locale, '/why/');

  protected readonly state = computed(() => this.live() ?? finalState(this.benchmark()));
  protected readonly ferrflowReadout = computed(() =>
    formatMs(this.state().ferrflowDone ? this.benchmark().ferrflowMs : 0, this.locale),
  );
  protected readonly competitorReadout = computed(() =>
    formatMs(this.state().competitorMs, this.locale),
  );
  protected readonly ferrflowBar = computed(() => {
    const { ferrflowMs, competitorMs } = this.benchmark();
    return scaleX(this.state().ferrflowDone ? ferrflowBarPercent(ferrflowMs, competitorMs) : 0);
  });
  protected readonly competitorBar = computed(() =>
    scaleX(progressPercent(this.state().competitorMs, this.benchmark().competitorMs)),
  );
  protected readonly speedup = computed(() => {
    const { ferrflowMs, competitorMs } = this.benchmark();
    return speedup(ferrflowMs, competitorMs);
  });
  protected readonly label = computed(() => {
    const { packages, ferrflowMs, competitor, competitorMs } = this.benchmark();
    const ours = formatMs(ferrflowMs, this.locale);
    const theirs = formatMs(competitorMs, this.locale);
    return $localize`:@@home.speed.label:ferrflow release dry run on ${packages}:PACKAGES: packages finishes in ${ours}:OURS:, ${competitor}:COMPETITOR: takes ${theirs}:THEIRS:`;
  });

  constructor() {
    afterNextRender(() => this.init());
    inject(DestroyRef).onDestroy(() => {
      this.observer?.disconnect();
      this.motionQuery?.removeEventListener('change', this.onMotionChange);
      this.sequence?.destroy();
    });
  }

  protected replay(): void {
    this.sequence?.start();
  }

  private init(): void {
    this.sequence = new RaceSequence(this.benchmark(), (state) => this.live.set(state));
    this.motionQuery = matchMedia(REDUCED_MOTION_QUERY);
    this.motionQuery.addEventListener('change', this.onMotionChange);
    if (this.motionQuery.matches) {
      this.showReducedMotion();
      return;
    }
    this.sequence.reset();
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.observer?.disconnect();
        this.sequence?.start();
      },
      { threshold: START_WHEN_VISIBLE },
    );
    this.observer.observe(this.host.nativeElement);
  }

  private showReducedMotion(): void {
    this.observer?.disconnect();
    this.sequence?.showFinal();
  }
}
