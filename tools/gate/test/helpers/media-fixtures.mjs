import { runProgramText } from '../../lib/process.mjs';
import { gateProjectRoot } from '../../lib/context.mjs';
import path from 'node:path';

const segment = (marker, payload) => {
  const length = Buffer.alloc(2);
  length.writeUInt16BE(payload.length + 2);
  return Buffer.concat([Buffer.from([0xff, marker]), length, payload]);
};

function huffmanTable(classAndId) {
  const counts = Buffer.alloc(16);
  counts[0] = 1;
  return Buffer.concat([Buffer.from([classAndId]), counts, Buffer.from([0x00])]);
}

// An 8x8 grey baseline JPEG: one block whose DC difference and AC run are both the single one-bit code "0".
export function jpegBytes() {
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    segment(0xdb, Buffer.concat([Buffer.from([0x00]), Buffer.alloc(64, 1)])),
    segment(0xc0, Buffer.from([0x08, 0x00, 0x08, 0x00, 0x08, 0x01, 0x01, 0x11, 0x00])),
    segment(0xc4, huffmanTable(0x00)),
    segment(0xc4, huffmanTable(0x10)),
    segment(0xda, Buffer.from([0x01, 0x01, 0x00, 0x00, 0x3f, 0x00])),
    Buffer.from([0x3f, 0xff, 0xd9]),
  ]);
}

export function pdfBytes({ info = '<< /Producer (Gate fixture) >>', xmp = null, image = null, text = 'Visible text' } = {}) {
  const content = Buffer.from(`BT /F1 12 Tf 10 50 Td (${text}) Tj ET${image ? ' q 10 0 0 10 0 0 cm /Im1 Do Q' : ''}`);
  const objects = [
    Buffer.from(`<< /Type /Catalog /Pages 2 0 R${xmp ? ' /Metadata 7 0 R' : ''} >>`),
    Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    Buffer.from(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R${image ? ' /Resources << /XObject << /Im1 6 0 R >> >>' : ''} >>`,
    ),
    Buffer.concat([Buffer.from(`<< /Length ${content.length} >>\nstream\n`), content, Buffer.from('\nendstream')]),
    Buffer.from(info),
  ];
  if (image || xmp) {
    objects.push(
      image
        ? Buffer.concat([
            Buffer.from(
              `<< /Type /XObject /Subtype /Image /Width 8 /Height 8 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`,
            ),
            image,
            Buffer.from('\nendstream'),
          ])
        : Buffer.from('<< >>'),
    );
  }
  if (xmp) {
    const packet = Buffer.from(xmp);
    objects.push(
      Buffer.concat([
        Buffer.from(`<< /Type /Metadata /Subtype /XML /Length ${packet.length} >>\nstream\n`),
        packet,
        Buffer.from('\nendstream'),
      ]),
    );
  }
  const parts = [Buffer.from('%PDF-1.4\n')];
  const offsets = [];
  let size = parts[0].length;
  objects.forEach((body, index) => {
    offsets.push(size);
    const object = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), body, Buffer.from('\nendobj\n')]);
    parts.push(object);
    size += object.length;
  });
  const xref = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`, ...offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)].join('');
  parts.push(Buffer.from(`${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${size}\n%%EOF\n`));
  return Buffer.concat(parts);
}

export function xmpPacket(innerRdf) {
  return [
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    `<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">${innerRdf}</rdf:Description>`,
    '</rdf:RDF></x:xmpmeta>',
    '<?xpacket end="w"?>',
  ].join('\n');
}

export function writeWithExiftool(filePath, tagArguments) {
  const script = path.join(gateProjectRoot, '.tools', 'exiftool', 'exiftool');
  const result = runProgramText('perl', [script, '-config', '', '-q', '-overwrite_original', ...tagArguments, '--', filePath]);
  if (result.status !== 0) throw new Error(`exiftool could not write the fixture: ${result.stderr}`);
}
