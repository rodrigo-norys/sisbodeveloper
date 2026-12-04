export function createFinding(check, location, detail) {
  return { check, location, detail };
}

export function formatLocation(location) {
  if (location.settingsFile !== undefined) return `${location.settingsFile} ${location.rule}`;
  const prefix = location.commit ? `${location.commit} ` : '';
  if (location.field !== undefined) return `${prefix}${location.file} [${location.field}]`;
  if (location.line !== undefined) return `${prefix}${location.file}:${location.line}`;
  return `${prefix}${location.file}`;
}

export function formatFinding(finding) {
  return `${finding.check}  ${formatLocation(finding.location)}  ${finding.detail}`;
}

export function formatSummary({ mode, checksRun, findings, notices }) {
  return `gate  ${mode}: ${checksRun} checks, ${findings} findings, ${notices} notices`;
}
