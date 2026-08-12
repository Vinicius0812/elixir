const fs = require('node:fs');
const path = require('node:path');

const metroRoot = path.dirname(require.resolve('metro/package.json'));
const assetsPath = path.join(metroRoot, 'src', 'Assets.js');
const disableMarker = 'ELIXIR_DISABLED_IMAGE_TYPES';
const readMarker = 'ELIXIR_IMAGE_SIZE_BUFFER';
let source = fs.readFileSync(assetsPath, 'utf8');

if (!source.includes(disableMarker)) {
  const importLine =
    'var _imageSize = _interopRequireDefault(require("image-size"));';
  if (!source.includes(importLine)) {
    throw new Error('Não foi possível localizar a importação image-size do Metro.');
  }
  source = source.replace(
    importLine,
    `${importLine}\n// ${disableMarker}\nrequire("image-size").disableTypes(["heif", "icns", "jxl", "jxl-stream"]);`,
  );
}

if (!source.includes(readMarker)) {
  const pathInput = ': assetInfo.files[0];';
  if (!source.includes(pathInput)) {
    throw new Error('Não foi possível localizar a leitura de assets do Metro.');
  }
  source = source.replace(
    pathInput,
    `: _fs.default.readFileSync(assetInfo.files[0]); // ${readMarker}`,
  );
}

fs.writeFileSync(assetsPath, source, 'utf8');
console.log('Compatibilidade segura de image-size aplicada ao Metro.');
