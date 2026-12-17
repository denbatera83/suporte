/* Só no APK: o celular não tem pendrive, então o "pendrive" vira uma pasta guardada dentro do app
   (sistema de arquivos privado do navegador). Ela abre sozinha. E o botão VOLTAR fecha menu e janelas. */
window.__apk = true;
(function () {
  if (!(navigator.storage && navigator.storage.getDirectory)) return;
  const pasta = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Pendrive do RD Gamer', { create: true });
  window.showDirectoryPicker = pasta;
  if (window.FileSystemHandle && !FileSystemHandle.prototype.queryPermission) {
    FileSystemHandle.prototype.queryPermission = async function () { return 'granted'; };
    FileSystemHandle.prototype.requestPermission = async function () { return 'granted'; };
  }
  try { navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
  let tentativas = 0;
  const abre = setInterval(async () => {
    if (++tentativas > 80) return clearInterval(abre);
    try {
      if (typeof FS === 'undefined' || !document.getElementById('mesa')) return;
      if (FS.raiz) return clearInterval(abre);
      if (tentativas < 6) return; // dá tempo do sistema lembrar a pasta sozinho
      clearInterval(abre); await usarRaiz(await pasta());
    } catch (e) {}
  }, 500);
})();
window.__rdVoltar = function () {
  try {
    const modal = document.querySelector('.modal');
    if (modal) { modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
    const m = document.getElementById('menu');
    if (m && !m.hidden && typeof alternarMenu === 'function') { alternarMenu(); return true; }
    if (typeof jAtiva !== 'undefined' && jAtiva && !jAtiva.min && JANS.has(jAtiva)) { jAtiva.fechar(); return true; }
  } catch (e) {}
  return false;
};
