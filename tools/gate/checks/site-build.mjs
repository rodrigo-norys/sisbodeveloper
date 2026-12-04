import { createFinding } from '../lib/findings.mjs';
import { hasSite, SITE_CONFIG_FILE, siteBuild } from '../lib/site.mjs';

const CHECK = 'site-build';

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    if (!hasSite(context)) return [];
    const build = siteBuild(context);
    return build.ok ? [] : [createFinding(CHECK, { file: SITE_CONFIG_FILE }, build.error)];
  },
};
