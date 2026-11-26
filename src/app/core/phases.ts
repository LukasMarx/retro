import { OptionalPhase, PHASES, Phase, RetroSettings } from './model';

const OPTIONAL_PHASES: readonly Phase[] = ['checkin', 'review', 'group', 'vote'];

export const isPhaseEnabled = (phase: Phase, settings: RetroSettings): boolean =>
  !OPTIONAL_PHASES.includes(phase) || settings.enabledPhases[phase as OptionalPhase];

export const activePhases = (settings: RetroSettings): Phase[] => PHASES.filter((phase) => isPhaseEnabled(phase, settings));

export const neighbourPhase = (current: Phase, settings: RetroSettings, step: 1 | -1): Phase | null => {
  const phases = activePhases(settings);
  const index = phases.indexOf(current);
  return phases[index + step] ?? null;
};
