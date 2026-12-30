import addresses from './addresses.mjs';
import adrDependencies from './adr-dependencies.mjs';
import ansibleLint from './ansible-lint.mjs';
import buildArtifacts from './build-artifacts.mjs';
import envFiles from './env-files.mjs';
import galaxyPins from './galaxy-pins.mjs';
import html from './html.mjs';
import identifiers from './identifiers.mjs';
import lineEndings from './line-endings.mjs';
import links from './links.mjs';
import metadata from './metadata.mjs';
import monitorTests from './monitor-tests.mjs';
import noScript from './no-script.mjs';
import npmrc from './npmrc.mjs';
import permissions from './permissions.mjs';
import projectInstructions from './project-instructions.mjs';
import pythonRequirements from './python-requirements.mjs';
import sandboxSettings from './sandbox-settings.mjs';
import secrets from './secrets.mjs';
import serverScripts from './server-scripts.mjs';
import signatures from './signatures.mjs';
import siteBuild from './site-build.mjs';
import siteTests from './site-tests.mjs';
import types from './types.mjs';
import userPaths from './user-paths.mjs';
import versions from './versions.mjs';
import workflows from './workflows.mjs';

export const checks = [
  envFiles,
  buildArtifacts,
  secrets,
  userPaths,
  addresses,
  metadata,
  identifiers,
  versions,
  npmrc,
  signatures,
  adrDependencies,
  lineEndings,
  permissions,
  sandboxSettings,
  projectInstructions,
  siteBuild,
  types,
  html,
  links,
  noScript,
  siteTests,
  workflows,
  ansibleLint,
  galaxyPins,
  pythonRequirements,
  serverScripts,
  monitorTests,
];
