import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import addresses from '../checks/addresses.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const ipv4 = (...parts) => parts.join('.');
const ipv6 = (...groups) => groups.join(':');
const lines = (findings) => findings.map(formatFinding);

const ONE_PER_RANGE = [
  [ipv4(10, 20, 30, 40), '10.0.0.0/8'],
  [ipv4(172, 20, 1, 2), '172.16.0.0/12'],
  [ipv4(192, 168, 7, 8), '192.168.0.0/16'],
  [ipv4(100, 100, 1, 1), '100.64.0.0/10'],
  [ipv4(169, 254, 9, 9), '169.254.0.0/16'],
  [ipv6('fd12', '', '1'), 'fc00::/7'],
  [ipv6('fe80', '', 'a1'), 'fe80::/10'],
];

describe('addresses check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  for (const [address, range] of ONE_PER_RANGE) {
    test(`fails on an address in ${range}, with and without a mask`, async () => {
      fixture.write('net/hosts.txt', `host ${address}\nnet ${address}/24 here\n`);
      assert.deepEqual(lines(await fixture.runCheck(addresses)), [
        `addresses  net/hosts.txt:1  private address in ${range}`,
        `addresses  net/hosts.txt:2  private address in ${range}`,
      ]);
    });
  }

  test('fails on an IPv6 address in its compressed, expanded and upper-case forms', async () => {
    const forms = [ipv6('fd00', '', '5'), ipv6('fd00', '0', '0', '0', '0', '0', '0', '5'), ipv6('FD00', '', '5')];
    fixture.write('net/v6.txt', `${forms.join('\n')}\n`);
    assert.deepEqual(lines(await fixture.runCheck(addresses)), [
      'addresses  net/v6.txt:1  private address in fc00::/7',
      'addresses  net/v6.txt:2  private address in fc00::/7',
      'addresses  net/v6.txt:3  private address in fc00::/7',
    ]);
  });

  test('fails on an IPv4 address mapped into IPv6, once', async () => {
    fixture.write('net/mapped.txt', `${ipv6('', '', 'ffff', ipv4(10, 1, 1, 1))}\n`);
    assert.deepEqual(lines(await fixture.runCheck(addresses)), ['addresses  net/mapped.txt:1  private address in 10.0.0.0/8']);
  });

  test('passes each range written exactly in CIDR notation, the loopback addresses and a version string', async () => {
    fixture.write('docs/ranges.md', `${ONE_PER_RANGE.map(([, range]) => range).join(', ')}\n127.0.0.1 and ::1\nnode 22.23.2\n`);
    assert.deepEqual(lines(await fixture.runCheck(addresses)), []);
  });

  test('leaves package-lock.json out', async () => {
    fixture.write('package-lock.json', `{ "version": "${ipv4(10, 0, 0, 1)}" }\n`).write('sub/package-lock.json', `${ipv4(192, 168, 0, 1)}\n`);
    assert.deepEqual(lines(await fixture.runCheck(addresses)), []);
  });
});
