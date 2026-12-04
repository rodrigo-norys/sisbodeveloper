import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import metadata from '../checks/metadata.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';
import { jpegBytes, pdfBytes, writeWithExiftool, xmpPacket } from './helpers/media-fixtures.mjs';

const OWNER = ['Rodrigo', 'Norys'].join(' ');
const ABSOLUTE = `/${'home'}/${['ma', 'ria'].join('')}/art/logo.png`;
const GPS = ['-GPSLatitude=1.5', '-GPSLatitudeRef=S', '-GPSLongitude=2.5', '-GPSLongitudeRef=W'];
const lines = (findings) => findings.map(formatFinding);

describe('metadata check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const filePath = (file) => path.join(fixture.root, file);

  function jpegWith(file, tagArguments) {
    fixture.write(file, jpegBytes());
    writeWithExiftool(filePath(file), tagArguments);
  }

  test('fails on a JPEG with GPS written by ExifTool, citing each location field', async () => {
    jpegWith('img/photo.jpg', GPS);
    const findings = lines(await fixture.runCheck(metadata));
    assert.ok(findings.includes('metadata  img/photo.jpg [GPS:GPSLatitude]  location field'), findings.join('\n'));
    assert.ok(findings.includes('metadata  img/photo.jpg [GPS:GPSLongitude]  location field'));
  });

  test('fails on an author and a place in an image', async () => {
    jpegWith('img/photo.jpg', ['-Artist=Somebody', '-IPTC:City=Somewhere']);
    const findings = lines(await fixture.runCheck(metadata));
    assert.ok(findings.includes('metadata  img/photo.jpg [IFD0:Artist]  author field'), findings.join('\n'));
    assert.ok(findings.includes('metadata  img/photo.jpg [IPTC:City]  location field'));
  });

  test("fails on a PDF with Author in its document information", async () => {
    fixture.write('docs/resume.pdf', pdfBytes({ info: '<< /Author (Some Person) >>' }));
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  docs/resume.pdf [PDF:Author]  author field']);
  });

  test('fails on a PDF with a creator in its XMP', async () => {
    fixture.write('docs/resume.pdf', pdfBytes({ xmp: xmpPacket('<dc:creator><rdf:Seq><rdf:li>Some Person</rdf:li></rdf:Seq></dc:creator>') }));
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  docs/resume.pdf [XMP-dc:Creator]  author field']);
  });

  test('fails on a PDF embedding an image with GPS', async () => {
    jpegWith('tmp/photo.jpg', GPS);
    fixture.write('docs/album.pdf', pdfBytes({ image: readFileSync(filePath('tmp/photo.jpg')) })).remove('tmp');
    const findings = lines(await fixture.runCheck(metadata));
    assert.ok(findings.includes('metadata  docs/album.pdf [Doc1:GPS:GPSLatitude]  location field'), findings.join('\n'));
  });

  test('fails on a PDF whose Author ExifTool deleted, as an earlier revision', async () => {
    fixture.write('docs/resume.pdf', pdfBytes({ info: '<< /Author (Some Person) /Producer (Writer 1.0) >>' }));
    writeWithExiftool(filePath('docs/resume.pdf'), ['-Author=']);
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  docs/resume.pdf [PDF:Author]  author field, earlier revision']);
  });

  test('fails as a file it cannot read on a PDF whose ExifTool update is corrupted', async () => {
    fixture.write('docs/resume.pdf', pdfBytes({ info: '<< /Producer (Writer 1.0) >>' }));
    writeWithExiftool(filePath('docs/resume.pdf'), ['-Title=Resume']);
    const content = readFileSync(filePath('docs/resume.pdf'), 'latin1');
    writeFileSync(filePath('docs/resume.pdf'), content.replace('%BeginExifToolUpdate', '%BeginExifToolUpdatX'), 'latin1');
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  docs/resume.pdf  cannot read: Previous ExifTool update is corrupted']);
  });

  test('fails on an absolute path in a PDF field', async () => {
    fixture.write('docs/export.pdf', pdfBytes({ info: `<< /Creator (${ABSOLUTE}) >>` }));
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  docs/export.pdf [PDF:Creator]  absolute path']);
  });

  test('fails on an SVG with an author in its metadata element', async () => {
    fixture.write(
      'img/logo.svg',
      `<svg xmlns="http://www.w3.org/2000/svg"><metadata><rdf:RDF><cc:Work><dc:creator><cc:Agent><dc:title>Some Person</dc:title></cc:Agent></dc:creator></cc:Work></rdf:RDF></metadata><text>${OWNER}</text></svg>\n`,
    );
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  img/logo.svg [metadata dc:creator]  author field']);
  });

  test('fails on an SVG with an absolute path in an editor attribute', async () => {
    fixture.write('img/logo.svg', `<svg xmlns="http://www.w3.org/2000/svg" inkscape:export-filename="${ABSOLUTE}"><rect/></svg>\n`);
    assert.deepEqual(lines(await fixture.runCheck(metadata)), ['metadata  img/logo.svg [inkscape:export-filename]  absolute path']);
  });

  test("passes an image with no metadata, a PDF whose Creator and Producer name a program, and the owner's name in visible text", async () => {
    fixture.write('img/plain.jpg', jpegBytes());
    fixture.write('docs/resume.pdf', pdfBytes({ info: '<< /Creator (Writer) /Producer (LibreOffice 7.6) >>', text: OWNER }));
    fixture.write('img/logo.svg', `<svg xmlns="http://www.w3.org/2000/svg"><title>${OWNER}</title><text>${OWNER}</text><a href="/about/">x</a></svg>\n`);
    assert.deepEqual(lines(await fixture.runCheck(metadata)), []);
  });

  test('reads the staged content', async () => {
    fixture.write('docs/resume.pdf', pdfBytes({ info: '<< /Author (Some Person) >>' })).stage();
    fixture.write('docs/resume.pdf', pdfBytes());
    assert.deepEqual(lines(await fixture.runCheck(metadata, 'staged')), ['metadata  docs/resume.pdf [PDF:Author]  author field']);
  });
});
