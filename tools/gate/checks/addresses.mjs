import { BlockList, isIP } from 'node:net';
import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';

const CHECK = 'addresses';

const RANGES = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '100.64.0.0/10', '169.254.0.0/16', 'fc00::/7', 'fe80::/10'].map(
  (cidr) => {
    const [address, prefix] = cidr.split('/');
    const family = isIP(address) === 4 ? 'ipv4' : 'ipv6';
    const list = new BlockList();
    list.addSubnet(address, Number(prefix), family);
    return { cidr, address, prefix: Number(prefix), family, list };
  },
);

const CANDIDATES = [
  /(?<![\w.:])(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?(?!\d|\.\d)/g,
  /(?<![\w:.])((?:[0-9A-Fa-f]{0,4}:){2,7}[0-9A-Fa-f.]{0,15})(?:\/(\d{1,3}))?(?![\w:])/g,
];

const canonical = (address, family) => (family === 'ipv6' ? new URL(`http://[${address}]`).hostname.slice(1, -1) : address);

function privateRangeOf(token, mask) {
  const version = isIP(token);
  if (version === 0) return null;
  const family = version === 4 ? 'ipv4' : 'ipv6';
  const range = RANGES.find(({ list }) => list.check(token, family));
  if (!range) return null;
  const isTheRangeItself =
    mask !== undefined && Number(mask) === range.prefix && range.family === family && canonical(token, family) === range.address;
  return isTheRangeItself ? null : range;
}

export default {
  id: CHECK,
  modes: ['full', 'staged', 'history'],
  run(context) {
    const findings = [];
    for (const entry of context.files()) {
      if (path.posix.basename(entry.path) === 'package-lock.json') continue;
      for (const line of entry.lines()) {
        for (const pattern of CANDIDATES) {
          for (const match of line.text.matchAll(pattern)) {
            const range = privateRangeOf(match[1], match[2]);
            if (range) {
              findings.push(
                createFinding(CHECK, context.locate(entry, { line: line.number }), `private address in ${range.cidr}`),
              );
            }
          }
        }
      }
    }
    return findings;
  },
};
