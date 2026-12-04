import { existsSync } from 'node:fs';
import path from 'node:path';
import { GateError } from './process.mjs';

export const pythonProgram = (context, name) => path.join(context.toolsDirectory, 'python', 'bin', name);

export function pythonTool(name, isNeeded) {
  return {
    name: `python:${name}`,
    verify(context) {
      if (isNeeded(context) && !existsSync(pythonProgram(context, name))) {
        throw new GateError(`${name} is not installed in .tools/python; run tools/python/install.sh`);
      }
    },
  };
}
