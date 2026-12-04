import { generateKeyPairSync, randomBytes, randomInt } from 'node:crypto';

const BASE62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const URL_SAFE = `${BASE62}_-`;

const randomText = (length, alphabet = BASE62) =>
  Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join('');

const compactJson = (value) => JSON.stringify(value);

export const githubToken = () => ['gh', 'p_'].join('') + randomText(36);

export const npmToken = () => ['np', 'm_'].join('') + randomText(36);

export const privateKeyPem = () => generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' });

export const tunnelToken = () =>
  Buffer.from(compactJson({ a: randomBytes(16).toString('hex'), t: crypto.randomUUID(), s: randomBytes(32).toString('base64') })).toString('base64');

export const tunnelCredentialsFile = () =>
  `${JSON.stringify(
    { AccountTag: randomBytes(16).toString('hex'), TunnelSecret: randomBytes(32).toString('base64'), TunnelID: crypto.randomUUID() },
    null,
    2,
  )}\n`;

export const tunnelCertificate = () =>
  ['-----BEGIN ARGO', 'TUNNEL TOKEN-----'].join(' ') +
  `\n${randomBytes(120).toString('base64')}\n` +
  ['-----END ARGO', 'TUNNEL TOKEN-----'].join(' ') +
  '\n';

export const claudeAccessToken = () => ['sk-ant-', 'oat01-'].join('') + randomText(95, URL_SAFE);

export const claudeRefreshToken = () => ['sk-ant-', 'ort01-'].join('') + randomText(95, URL_SAFE);
