const archiver = require('archiver');

/** Streams files ({ path, content }) as a zip download. */
function sendZip(res, filename, files) {
  res.attachment(filename);
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.on('error', (err) => res.destroy(err));
  archive.pipe(res);
  for (const file of files) archive.append(file.content, { name: file.path });
  return archive.finalize();
}

/** "/" → "home", "/blog/post" → "blog-post" */
const slugify = (url) => String(url).replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-') || 'home';

module.exports = { sendZip, slugify };
