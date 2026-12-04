import addresses from './addresses.mjs';
import adrDependencies from './adr-dependencies.mjs';
import buildArtifacts from './build-artifacts.mjs';
import envFiles from './env-files.mjs';
import identifiers from './identifiers.mjs';
import lineEndings from './line-endings.mjs';
import metadata from './metadata.mjs';
import npmrc from './npmrc.mjs';
import permissions from './permissions.mjs';
import projectInstructions from './project-instructions.mjs';
import sandboxSettings from './sandbox-settings.mjs';
import secrets from './secrets.mjs';
import signatures from './signatures.mjs';
import userPaths from './user-paths.mjs';
import versions from './versions.mjs';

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
];
