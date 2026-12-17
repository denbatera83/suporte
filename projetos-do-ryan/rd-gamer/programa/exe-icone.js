// Troca o ícone e o nome ("Ryan OS") dentro do RyanOS.exe do Windows, direto do Linux.
// Uso: node exe-icone.js <RyanOS.exe> <icone.ico>   (precisa do pacote "resedit")
const fs = require('fs');
const ResEdit = require('resedit');
const [arqExe, arqIco] = process.argv.slice(2);

const exe = ResEdit.NtExecutable.from(fs.readFileSync(arqExe), { ignoreCert: true });
const res = ResEdit.NtExecutableResource.from(exe);
const icone = ResEdit.Data.IconFile.from(fs.readFileSync(arqIco));
const grupos = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const id = grupos.length ? grupos[0].id : 1, lang = grupos.length ? grupos[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, icone.icons.map(i => i.data));

const versoes = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
if (versoes.length) {
  const v = versoes[0];
  for (const l of v.getAllLanguagesForStringValues()) {
    v.setStringValues(l, { FileDescription: 'Ryan OS', ProductName: 'Ryan OS', InternalName: 'RyanOS', OriginalFilename: 'RyanOS.exe', CompanyName: 'Ryan', LegalCopyright: 'Ryan OS (feito com Electron)' });
  }
  v.outputToResourceEntries(res.entries);
}
res.outputResource(exe);
fs.writeFileSync(arqExe, Buffer.from(exe.generate()));
console.log('ícone e nome trocados em', arqExe);
