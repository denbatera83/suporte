/* RYAN OS — ponte entre a página e o programa (roda antes da página).
   1) Traz do pendrive (RyanOS/dados/salvo.json) as configurações, os botões
      do controle e o progresso dos jogos, e grava de volta quando mudam.
   2) Dá à página o "ryanNativo": mexer nos arquivos do pendrive sem pedir
      permissão, tela cheia e desligar. */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

let caminhoPag = '';
try { caminhoPag = decodeURIComponent(location.pathname); } catch (e) {}
const principal = location.protocol === 'file:' && /RyanOS\.html$/i.test(caminhoPag);

let salvarJa = () => {};
if (principal) {
  // ---------- localStorage <-> salvo.json ----------
  try {
    const texto = ipcRenderer.sendSync('salvo-ler');
    const obj = texto ? JSON.parse(texto) : null;
    if (obj && typeof obj === 'object') {
      localStorage.clear();
      for (const [k, v] of Object.entries(obj)) localStorage.setItem(k, String(v));
    }
  } catch (e) {}
  const foto = () => {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
    return JSON.stringify(o);
  };
  let ultimo = ''; try { ultimo = foto(); } catch (e) {}
  let timer = null;
  const salvar = agora => {
    clearTimeout(timer); timer = null;
    let t; try { t = foto(); } catch (e) { return; }
    if (t === ultimo) return;
    ultimo = t;
    if (agora) ipcRenderer.sendSync('salvo-gravar-ja', t); else ipcRenderer.send('salvo-gravar', t);
  };
  salvarJa = () => salvar(true);
  // jogos e janelas mudando o localStorage avisam aqui; e de 3 em 3 segundos confere de novo
  window.addEventListener('storage', () => { if (!timer) timer = setTimeout(() => salvar(false), 700); });
  setInterval(() => salvar(false), 3000);
  window.addEventListener('pagehide', () => salvar(true));
}

const pede = (canal, ...a) => ipcRenderer.invoke(canal, ...a);
contextBridge.exposeInMainWorld('ryanNativo', {
  plataforma: process.platform,
  info: () => pede('info'),
  listar: rel => pede('listar', rel),
  stat: rel => pede('stat', rel),
  ler: rel => pede('ler', rel),
  gravar: (rel, bytes) => pede('gravar', rel, bytes),
  criarPasta: rel => pede('criar-pasta', rel),
  apagar: rel => pede('apagar', rel),
  mover: (de, para) => pede('mover', de, para),
  copiar: (de, para) => pede('copiar', de, para),
  espaco: () => pede('espaco'),
  medir: rel => pede('medir', rel),
  dadosLer: nome => pede('dados-ler', nome),
  dadosGravar: (nome, bytes) => pede('dados-gravar', nome, bytes),
  dadosApagar: nome => pede('dados-apagar', nome),
  salvarAgora: () => salvarJa(),
  telaCheia: () => pede('tela-cheia'),
  sair: () => { salvarJa(); ipcRenderer.send('sair'); },
  aoPedirSair: f => { ipcRenderer.on('pedir-sair', () => f()); },
  aoDownload: f => { ipcRenderer.on('download', (e, d) => f(d)); },
  respostaDownload: (id, sim) => pede('download-resposta', id, sim),
  aoTelaCheia: f => { ipcRenderer.on('tela-cheia', (e, v) => f(!!v)); },
});
