// A local preview server for the files index.html uses. No npm install required.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.m4a': 'audio/mp4',
};
function previewServer() {
  return http.createServer((req, res) => {
    const name = req.url.split('?')[0];
    const resource = name === '/' ? '/index.html' : name;
    if (
      !/^\/(?:index\.html|src\/[\w-]+\.(?:css|js)|vendor\/three\/three\.min\.js|assets\/(?:scenes\/[\w-]+\.png|audio\/[\w-]+\.m4a))$/.test(
        resource
      )
    ) {
      return res.writeHead(404).end();
    }
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    const file = path.join(root, resource);
    const info = fs.statSync(file, { throwIfNoEntry: false });
    if (!info?.isFile()) return res.writeHead(404).end();
    let start = 0,
      end = info.size - 1;
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
      if (start > end) return res.writeHead(416, { 'Content-Range': 'bytes */' + info.size }).end();
      res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + info.size);
    }
    res.writeHead(range ? 206 : 200, {
      'Content-Type': mime[path.extname(file)],
      'Content-Length': end - start + 1,
      'Cache-Control': 'no-cache',
      'Accept-Ranges': 'bytes',
    });
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(file, { start, end });
    stream.on('error', (err) => res.destroy(err));
    stream.pipe(res);
    res.once('close', () => stream.destroy());
  });
}
if (require.main === module) {
  const app = previewServer();
  app.listen(Number(process.env.PORT || 4173), '127.0.0.1', () =>
    console.log('打开 http://127.0.0.1:' + app.address().port + '/ 预览。按 Ctrl+C 退出。')
  );
}
module.exports = { previewServer };
