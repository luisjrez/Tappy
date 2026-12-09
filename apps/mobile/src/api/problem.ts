import type { ApiFailure } from './http';

export type Problem =
  ApiFailure | { ok: false; kind: 'malformed' } | { ok: false; kind: 'session_ended' };

export class ApiProblem extends Error {
  readonly problem: Problem;

  constructor(problem: Problem) {
    super(`API problem: ${problem.kind}`);
    this.problem = problem;
  }
}

export const problemKind = (error: unknown): Problem['kind'] | null =>
  error instanceof ApiProblem ? error.problem.kind : null;
