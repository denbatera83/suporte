import { NodeIO } from '@gltf-transform/core';
import { weld, simplify, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const [ent, sai, razao] = process.argv.slice(2);
const io = new NodeIO(); const doc = await io.read(ent);
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +razao, error: 0.002, lockBorder: true }), prune());
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) console.log(m.getName(), p.getAttribute('POSITION').getCount(), p.getIndices().getCount() / 3);
await io.write(sai, doc);
