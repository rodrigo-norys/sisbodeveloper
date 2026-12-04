import { createFinding } from '../lib/findings.mjs';

const CHECK = 'line-endings';
const NOT_LF = { 'i/crlf': 'stored with CRLF in the index', 'i/mixed': 'stored with mixed line endings in the index' };

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const findings = [];
    for (const record of context.git(['ls-files', '--eol', '-z']).toString('utf8').split('\0')) {
      const tab = record.indexOf('\t');
      if (tab === -1) continue;
      const indexEnding = record.slice(0, tab).trim().split(/\s+/)[0];
      if (NOT_LF[indexEnding]) findings.push(createFinding(CHECK, { file: record.slice(tab + 1) }, NOT_LF[indexEnding]));
    }
    return findings;
  },
};
