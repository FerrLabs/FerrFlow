import { benchmarks } from '../data/benchmarks';
import {
  SPEED_FIXTURE,
  SPEED_FIXTURE_SHAPE,
  selectSpeedBenchmark,
  type SpeedBenchmark,
} from './speed-selection';

export function speedBenchmark(): SpeedBenchmark | undefined {
  return selectSpeedBenchmark(benchmarks.benchmarks, SPEED_FIXTURE, SPEED_FIXTURE_SHAPE);
}
