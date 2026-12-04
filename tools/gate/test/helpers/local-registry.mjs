import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

// Run as a child process: node local-registry.mjs <tarball> <name> <version> <valid|invalid>.
// It serves one package and the registry's signing key, then prints the port it listens on.
const [tarballPath, name, version, mode] = process.argv.slice(2);
const tarball = readFileSync(tarballPath);
const integrity = `sha512-${createHash('sha512').update(tarball).digest('base64')}`;
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const publicDer = publicKey.export({ type: 'spki', format: 'der' });
const keyid = `SHA256:${createHash('sha256').update(publicDer).digest('base64').replace(/=+$/, '')}`;
const signedText = mode === 'valid' ? `${name}@${version}:${integrity}` : `${name}@${version}:sha512-other`;
const signature = sign('sha256', Buffer.from(signedText), privateKey).toString('base64');

const server = createServer((request, response) => {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const send = (status, body, type = 'application/json') => {
    response.writeHead(status, { 'content-type': type });
    response.end(body);
  };
  if (request.url === '/-/npm/v1/keys') {
    return send(200, JSON.stringify({ keys: [{ expires: null, keyid, keytype: 'ecdsa-sha2-nistp256', scheme: 'ecdsa-sha2-nistp256', key: publicDer.toString('base64') }] }));
  }
  if (request.url === `/${name}`) {
    return send(
      200,
      JSON.stringify({
        name,
        'dist-tags': { latest: version },
        time: { created: '2020-01-01T00:00:00.000Z', modified: '2020-01-01T00:00:00.000Z', [version]: '2020-01-01T00:00:00.000Z' },
        versions: {
          [version]: {
            name,
            version,
            dist: { tarball: `${origin}/${name}/-/${name}-${version}.tgz`, integrity, signatures: [{ keyid, sig: signature }] },
          },
        },
      }),
    );
  }
  if (request.url === `/${name}/-/${name}-${version}.tgz`) return send(200, tarball, 'application/octet-stream');
  return send(404, '{}');
});

server.listen(0, '127.0.0.1', () => process.stdout.write(`${server.address().port}\n`));
