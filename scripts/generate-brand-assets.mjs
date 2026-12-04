import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(root, 'assets/brand/tikum-logo.svg');
const outputDir = resolve(root, 'assets/images');

const source = readFileSync(sourcePath, 'utf8');
const withoutManifest = source.replace(
  /<metadata>[\s\S]*?<\/metadata>/,
  '',
);
const openTag = withoutManifest.slice(0, withoutManifest.indexOf('>') + 1);
const body = withoutManifest.slice(
  withoutManifest.indexOf('>') + 1,
  withoutManifest.lastIndexOf('</svg>'),
);
const markOnly = body.replace(/<rect[^>]*\/>/, '');

const wrap = (inner) => `${openTag}${inner}</svg>`;

function render(svg, size, name) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
  });
  const png = resvg.render().asPng();
  writeFileSync(resolve(outputDir, name), png);
  console.log(`${name}: ${size}x${size}, ${png.length} bytes`);
}

mkdirSync(outputDir, { recursive: true });

render(
  wrap(`<rect width="512" height="512" fill="#F8F6F1"/>${body}`),
  1024,
  'icon.png',
);

render(
  wrap(
    `<g transform="translate(30.72 30.72) scale(0.88)">${markOnly}</g>`,
  ),
  1024,
  'adaptive-icon.png',
);

render(wrap(body), 1024, 'splash.png');
render(wrap(markOnly), 256, 'mark.png');
