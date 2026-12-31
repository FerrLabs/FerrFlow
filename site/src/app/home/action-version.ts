import { benchmarks } from '../data/benchmarks';

const RELEASE = benchmarks.ferrflow_version.replace(/^ferrflow\s+/, '');

export const ACTION_MAJOR = `v${RELEASE.split('.')[0]}`;
