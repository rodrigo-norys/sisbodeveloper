import { spawnSync } from 'node:child_process';

export class GateError extends Error {
  constructor(message) {
    super(message);
    this.name = 'GateError';
  }
}

export class MissingProgramError extends GateError {
  constructor(program) {
    super(`${program} not found`);
    this.name = 'MissingProgramError';
    this.program = program;
  }
}

const MAX_OUTPUT_BYTES = 1024 * 1024 * 1024;

export function runProgram(program, args, { cwd, env, input } = {}) {
  const result = spawnSync(program, args, {
    cwd,
    env,
    input,
    shell: false,
    maxBuffer: MAX_OUTPUT_BYTES,
  });
  if (result.error) {
    if (result.error.code === 'ENOENT') throw new MissingProgramError(program);
    throw new GateError(`${program} could not run: ${result.error.message}`);
  }
  return {
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr.toString('utf8'),
  };
}

export function runProgramText(program, args, options) {
  const result = runProgram(program, args, options);
  return { ...result, stdout: result.stdout.toString('utf8') };
}
