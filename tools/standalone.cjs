// Run from the game root. Emit a single-file edition for local play.
const fs = require('node:fs'),
  path = require('node:path'),
  esbuild = require('esbuild')
const mime = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
}
const embedded = {},
  notices = []
for (const dir of ['vendor', 'sky', 'people', 'city', 'audio', 'maps', 'light']) {
  for (const f of fs.readdirSync(dir)) {
    let key = dir + '/' + f,
      ext = path.extname(f)
    if (ext === '.txt') notices.push(fs.readFileSync(key, 'utf8'))
    if (!['.png', '.jpg', '.webp', '.vol', '.mp3', '.bin'].includes(ext)) continue
    embedded[key] = [mime[ext] || 'application/octet-stream', fs.readFileSync(key).toString('base64')]
  }
}
const data = (f) => 'data:' + mime[path.extname(f)] + ';base64,' + fs.readFileSync(f).toString('base64')
let css = fs
  .readFileSync('ui.css', 'utf8')
  .replace(/url\(['"]?((?:vendor\/[a-z-]+\.woff2|\.\/cover.jpg))['"]?\)/g, (_, file) => 'url(' + data(file) + ')')
const main = fs
  .readFileSync('main.js', 'utf8')
  .replace(
    "import * as T from 'three'",
    "import * as T from 'three'\nT.DefaultLoadingManager.setURLModifier(resourceURL)",
  )
const js = esbuild.buildSync({
  stdin: { contents: main, resolveDir: process.cwd() },
  alias: { three: path.resolve('vendor/three.module.min.js') },
  bundle: true,
  define: { fetch: 'assetFetch' },
  format: 'esm',
  minify: true,
  target: 'es2022',
  write: false,
}).outputFiles[0].text
const prelude = [
  'const files=' + JSON.stringify(embedded) + ', urls=new Map();',
  'function resourceURL(src){',
  ' if (typeof src!=="string"||/^(blob|data):/.test(src)) return src;',
  ' const key=new URL(src,document.baseURI).pathname.split("/").slice(-2).join("/");',
  ' if(urls.has(key))return urls.get(key);',
  ' if(!files[key])return src;',
  ' const [mime,data]=files[key], raw=atob(data), bytes=new Uint8Array(raw.length);',
  ' for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);',
  ' const out=URL.createObjectURL(new Blob([bytes],{type:mime}));urls.set(key,out);delete files[key];return out;',
  '}',
  'const assetFetch=(src,...args)=>globalThis.fetch(resourceURL(src),...args);',
].join('\n')
let html = fs
  .readFileSync('index.html', 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace('<link rel="stylesheet" href="./ui.css" />', () => '<style>' + css + '</style>')
  .replaceAll('./mark.svg', data('mark.svg'))
  .replaceAll('src="mark.svg"', 'src="' + data('mark.svg') + '"')
  .replace(
    '<script type="module" src="./main.js"></script>',
    () =>
      '<script type="module">' +
      prelude +
      '\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>\n<pre hidden>' +
      notices.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</pre>',
  )
fs.writeFileSync(process.argv[2] || 'Sunder.html', html)
