import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';

const CHECK = 'env-files';
const ENVIRONMENT_FILE = /^\.env(\..+)?$/;

export default {
  id: CHECK,
  modes: ['full', 'staged', 'history'],
  run(context) {
    return context
      .files()
      .filter((entry) => ENVIRONMENT_FILE.test(path.posix.basename(entry.path)))
      .map((entry) => createFinding(CHECK, context.locate(entry), 'environment file'));
  },
};
