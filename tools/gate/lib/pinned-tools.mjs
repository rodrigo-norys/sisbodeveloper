import path from 'node:path';
import { GateError, MissingProgramError, runProgram, runProgramText } from './process.mjs';

function requireVersion(name, expected, program, args, context) {
  let result;
  try {
    result = runProgramText(program, args, { cwd: context.root, env: context.env });
  } catch (error) {
    if (error instanceof MissingProgramError) {
      throw new GateError(`${name} is not installed; run tools/gate/install/${name}.sh`);
    }
    throw error;
  }
  const reported = result.stdout.trim();
  if (result.status !== 0 || reported !== expected) {
    throw new GateError(`${name} is missing or reports "${reported}", pinned ${expected}; run tools/gate/install/${name}.sh`);
  }
}

export const betterleaks = {
  name: 'betterleaks',
  version: '1.10.1',
  program: (context) => path.join(context.toolsDirectory, 'betterleaks'),
  verify(context) {
    requireVersion(this.name, this.version, this.program(context), ['version'], context);
  },
};

export const exiftool = {
  name: 'exiftool',
  version: '13.63',
  script: (context) => path.join(context.toolsDirectory, 'exiftool', 'exiftool'),
  run(context, args) {
    return runProgram('perl', [this.script(context), '-config', '', ...args], { cwd: context.root, env: context.env });
  },
  verify(context) {
    requireVersion(this.name, this.version, 'perl', [this.script(context), '-config', '', '-ver'], context);
  },
};
