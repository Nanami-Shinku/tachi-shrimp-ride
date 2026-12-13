// Inline assets for a portable, offline HTML file. No install is required.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const mime = { '.png': 'image/png', '.m4a': 'audio/mp4' };

function pack({ localMusic = false } = {}) {
  const src = read('index.html');
  const licenses = ['LICENSE', 'vendor/three/LICENSE'].map(read).join('\n');
  const html = src
    .replace(
      /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g,
      (_, file) => '<style>\n' + read(file) + '\n</style>'
    )
    .replace(/<script\s+src="([^"]+)"><\/script>/g, (_, file) => {
      const script = read(file).replace(/<\/script/gi, '<\\/script');
      return '<script>\n' + script + '\n</script>';
    })
    .replace(/assets\/(scenes\/[a-z]+\.png|audio\/[a-z]+\.m4a)/g, (file) => {
      const source =
        localMusic && file.startsWith('assets/audio/') ? file.replace('assets/', 'local/') : file;
      const content = fs.readFileSync(path.join(root, source));
      return 'data:' + mime[path.extname(file)] + ';base64,' + content.toString('base64');
    })
    .replace('</head>', () => '<!--\n' + licenses + '\n-->\n</head>');
  const out = path.join(root, 'dist', localMusic ? 'personal.html' : 'tachi-shrimp-ride.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  return out;
}
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length && !(args.length === 1 && args[0] === '--local-music'))
    throw Error('Usage: node scripts/pack.cjs [--local-music]');
  console.log('Built', path.relative(root, pack({ localMusic: args.includes('--local-music') })));
}
module.exports = { pack };
