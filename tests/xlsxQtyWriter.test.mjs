import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import JSZip from 'jszip';

const { outputFiles } = await build({
  entryPoints: [new URL('../src/parsers/xlsxQtyWriter.ts', import.meta.url).pathname],
  bundle: true,
  format: 'esm',
  write: false,
  external: ['jszip'],
});
const code = outputFiles[0].text.replace(/from "jszip"/, `from "${import.meta.resolve('jszip')}"`);
const { writeQtyIntoOriginal } = await import(`data:text/javascript,${encodeURIComponent(code)}`);

test('changes order cells only', async () => {
  const src = new JSZip();
  src.file('xl/workbook.xml', '<workbook><sheets><sheet name="Worksheet" r:id="rId1"/></sheets></workbook>');
  src.file('xl/_rels/workbook.xml.rels', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
  src.file(
    'xl/worksheets/sheet1.xml',
    '<worksheet><sheetData><row r="12"><c r="G12" s="1"><v>1</v></c><c r="O12"><f>SUM(H12:N12)</f></c></row>' +
      '<row r="13"><c r="H13"><f>SUM(H12)</f></c></row></sheetData></worksheet>',
  );
  const input = await src.generateAsync({ type: 'arraybuffer' });
  const out = await writeQtyIntoOriginal(input, 'Worksheet', {
    days: [0, 0, 0, 0, 0, 0, 0],
    items: [{ q: [4, 0, 0, 0, 0, 0, 2] }],
    rows: [12],
  });
  const xml = await (await JSZip.loadAsync(out)).file('xl/worksheets/sheet1.xml').async('string');
  assert.match(xml, /<c r="H12" s="1"><v>4<\/v><\/c>/);
  assert.match(xml, /<c r="N12" s="1"><v>2<\/v><\/c><c r="O12"><f>SUM\(H12:N12\)<\/f><\/c>/);
  const before = await src.file('xl/worksheets/sheet1.xml').async('string');
  const withoutQty = xml.replace(/<c r="[HN]12"[^>]*><v>\d+<\/v><\/c>/g, '');
  assert.equal(withoutQty, before);
  assert.match(xml, /<c r="H13"><f>SUM\(H12\)<\/f><\/c>/);
});
