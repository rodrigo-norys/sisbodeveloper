const RULE = /^([A-Za-z][\w-]*)(?:\((.*)\))?$/s;

export function parseRule(text, list, source) {
  const match = RULE.exec(text.trim());
  if (!match) return { text, list, source, tool: null, specifier: null };
  return { text, list, source, tool: match[1], specifier: match[2] ?? null };
}

const INTERPRETERS = [
  'bash', 'sh', 'zsh', 'dash', 'ksh', 'fish', 'csh', 'tcsh', 'python', 'python2', 'python3', 'node', 'nodejs',
  'deno', 'bun', 'perl', 'ruby', 'irb', 'php', 'lua', 'luajit', 'Rscript', 'R', 'julia', 'pwsh', 'powershell',
  'osascript', 'tclsh', 'wish', 'awk', 'gawk', 'mawk', 'nawk', 'java', 'jshell', 'groovy', 'scala', 'swift',
];

const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn', 'bun', 'cnpm'];
const SCRIPT_SUBCOMMANDS = ['run', 'run-script', 'rum', 'urn', 'start', 'test', 't', 'tst', 'restart', 'stop'];

const ENVIRONMENT_RUNNERS = [
  ['npx'], ['pnpx'], ['bunx'], ['uvx'], ['npm', 'exec'], ['npm', 'x'], ['pnpm', 'dlx'], ['pnpm', 'exec'],
  ['yarn', 'dlx'], ['yarn', 'exec'], ['bun', 'x'], ['docker', 'exec'], ['docker', 'run'],
  ['docker', 'compose', 'exec'], ['docker', 'compose', 'run'], ['podman', 'exec'], ['podman', 'run'],
  ['kubectl', 'exec'], ['uv', 'run'], ['pipx', 'run'], ['poetry', 'run'], ['pipenv', 'run'], ['conda', 'run'],
  ['nix', 'run'], ['nix', 'shell'], ['nix-shell'], ['go', 'run'], ['cargo', 'run'], ['dotnet', 'run'],
];

const WRAPPERS = [
  'timeout', 'nice', 'nohup', 'env', 'xargs', 'sudo', 'doas', 'su', 'runuser', 'time', 'stdbuf', 'ionice',
  'watch', 'strace', 'ltrace', 'chroot', 'unbuffer', 'setsid', 'flock', 'parallel', 'command', 'builtin',
  'exec', 'eval', 'source', '.', 'chrt', 'taskset', 'unshare', 'nsenter', 'firejail', 'bwrap', 'script',
  'systemd-run', 'cpulimit', 'prlimit', 'numactl', 'faketime', 'torsocks', 'proxychains', 'caffeinate',
];

const FILE_EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];
const PATH_TOOLS = ['Read', ...FILE_EDIT_TOOLS];

const tooBroad = (shape) => `too broad: ${shape}`;

function bashTokens(specifier) {
  const normalized = specifier.trim().replace(/:\*$/, ' *');
  return normalized.split(/\s+/).filter(Boolean);
}

const hasWildcard = (text) => text.includes('*');

function skipOptions(tokens, start) {
  let index = start;
  while (index < tokens.length && tokens[index].startsWith('-') && !hasWildcard(tokens[index])) index += 1;
  return index;
}

function interpreterShape(tokens) {
  const first = tokens[0];
  if (hasWildcard(first)) {
    const prefix = first.slice(0, first.indexOf('*'));
    return prefix !== '' && INTERPRETERS.some((name) => name.startsWith(prefix));
  }
  const name = first.replace(/(\d+(\.\d+)*)$/, '');
  if (!INTERPRETERS.includes(name) && !INTERPRETERS.includes(first)) return false;
  const program = skipOptionsAndCode(tokens);
  return program === null || hasWildcard(program);
}

function skipOptionsAndCode(tokens) {
  for (let index = 1; index < tokens.length; index += 1) {
    if (hasWildcard(tokens[index])) return tokens[index];
    if (!tokens[index].startsWith('-')) return tokens[index];
  }
  return null;
}

function scriptRunnerShape(tokens) {
  if (!PACKAGE_MANAGERS.includes(tokens[0])) return false;
  const subcommandIndex = skipOptions(tokens, 1);
  const subcommand = tokens[subcommandIndex];
  if (subcommand === undefined) return false;
  if (hasWildcard(subcommand)) return true;
  if (!SCRIPT_SUBCOMMANDS.includes(subcommand)) return false;
  const scriptIndex = skipOptions(tokens, subcommandIndex + 1);
  return tokens[scriptIndex] !== undefined && hasWildcard(tokens[scriptIndex]);
}

function environmentRunnerShape(tokens) {
  return ENVIRONMENT_RUNNERS.some(
    (prefix) =>
      prefix.every((word, index) => tokens[index] === word) &&
      tokens.slice(prefix.length).some(hasWildcard),
  );
}

function wrapperShape(tokens) {
  if (!WRAPPERS.includes(tokens[0])) return false;
  let index = 1;
  while (
    index < tokens.length &&
    !hasWildcard(tokens[index]) &&
    (tokens[index].startsWith('-') || /^\d+(\.\d+)?[smhd]?$/.test(tokens[index]) || tokens[index].includes('='))
  ) {
    index += 1;
  }
  return tokens[index] !== undefined && hasWildcard(tokens[index]);
}

function classifyBash(specifier) {
  if (specifier === null || /^[\s*]*$/.test(specifier)) return tooBroad('whole terminal');
  if (specifier.trimStart().startsWith('*')) return tooBroad('starts with a wildcard');
  const tokens = bashTokens(specifier);
  if (interpreterShape(tokens)) return tooBroad('interpreter with a wildcard');
  if (scriptRunnerShape(tokens)) return tooBroad('script runner with a wildcard');
  if (environmentRunnerShape(tokens)) return tooBroad('environment runner with a wildcard');
  if (wrapperShape(tokens)) return tooBroad('wrapper followed only by a wildcard');
  if (tokens.length >= 3 && !hasWildcard(tokens[0]) && hasWildcard(tokens[1])) {
    return tooBroad('wildcard before the subcommand');
  }
  return null;
}

function isOutsideRepository(pathPattern) {
  const trimmed = pathPattern.trim();
  return (
    trimmed.startsWith('//') ||
    trimmed.startsWith('~') ||
    trimmed.startsWith('$HOME') ||
    trimmed.split('/').includes('..')
  );
}

function classifyWebFetch(specifier) {
  const domain = specifier?.startsWith('domain:') ? specifier.slice('domain:'.length).trim() : null;
  if (domain === null || domain === '' || /^\*(\.[^.]+)?$/.test(domain)) return tooBroad('WebFetch with no domain');
  return null;
}

export function classifyAllowRule(rule) {
  if (rule.list !== 'allow') return null;
  const { tool, specifier } = rule;
  if (tool === 'Bash') return classifyBash(specifier);
  if (['Agent', 'Task', 'Monitor'].includes(tool) && (specifier === null || specifier.trim() === '*')) {
    return tooBroad('Agent or Monitor');
  }
  if (tool === 'WebFetch') return classifyWebFetch(specifier);
  if (PATH_TOOLS.includes(tool)) {
    if (specifier !== null && isOutsideRepository(specifier)) return tooBroad('path outside the repository');
    const noPath = specifier === null || /^[\s*/]*$/.test(specifier);
    if (noPath && tool === 'Read') return tooBroad('path outside the repository');
    if (noPath) return tooBroad('Edit with no path');
  }
  return null;
}

export function rulesFromSettings(settings, source) {
  const permissions = settings?.permissions ?? {};
  const rules = [];
  for (const list of ['allow', 'ask', 'deny']) {
    const entries = Array.isArray(permissions[list]) ? permissions[list] : [];
    for (const text of entries) rules.push(parseRule(String(text), list, source));
  }
  return rules;
}
