// Deixa os modelos leves: tira animações, chapéu, mapas extras e diminui as texturas.
import { NodeIO } from '@gltf-transform/core';
import { prune, dedup } from '@gltf-transform/functions';
import sharp from 'sharp';
const io = new NodeIO();
const [ent, sai, tam, tirar] = process.argv.slice(2);
const doc = await io.read(ent); const root = doc.getRoot();
for (const a of root.listAnimations()) a.dispose();
const fora = (tirar || '').split(',').filter(Boolean);
for (const n of root.listNodes()) if (fora.includes(n.getName())) { const m = n.getMesh(); n.dispose(); if (m) m.dispose(); }
for (const m of root.listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setEmissiveTexture(null); }
await doc.transform(prune(), dedup());
for (const t of root.listTextures()) {
  const img = sharp(Buffer.from(t.getImage())); const meta = await img.metadata(); const lado = Math.min(+tam, meta.width);
  const temAlfa = meta.hasAlpha && t.getMimeType() === 'image/png';
  const buf = temAlfa ? await img.resize(lado, lado).png({ compressionLevel: 9, palette: true }).toBuffer() : await img.resize(lado, lado).flatten({ background: '#000' }).jpeg({ quality: 82 }).toBuffer();
  t.setImage(buf); t.setMimeType(temAlfa ? 'image/png' : 'image/jpeg'); if (t.getURI()) t.setURI(t.getURI().replace(/\.\w+$/, temAlfa ? '.png' : '.jpg'));
  console.log(' textura', t.getName(), meta.width, '->', lado, buf.length);
}
await io.write(sai, doc);
console.log(sai, 'ok');
