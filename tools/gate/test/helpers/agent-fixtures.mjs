export const VALID_SANDBOX = {
  enabled: true,
  failIfUnavailable: true,
  allowUnsandboxedCommands: false,
  autoAllowBashIfSandboxed: false,
  filesystem: { denyRead: ['~/'], allowRead: ['.'] },
  network: { allowedDomains: ['registry.npmjs.org'] },
};

export function settingsJson({ allow = [], ask = [], deny = [], sandbox = VALID_SANDBOX, bypass = 'disable', extra = {} } = {}) {
  const permissions = { allow, ask, deny };
  if (bypass !== null) permissions.disableBypassPermissionsMode = bypass;
  const settings = { permissions, ...extra };
  if (sandbox !== null) settings.sandbox = sandbox;
  return `${JSON.stringify(settings, null, 2)}\n`;
}
