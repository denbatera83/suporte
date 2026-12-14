/* =====================================================================
   RYAN OS — modo PROGRAMA (RyanOS.exe no Windows, ryanos no Linux).
   Só liga quando a página roda dentro do programa (window.ryanNativo).
   - O pendrive abre sozinho, sem pedir permissão.
   - Imita as "alças" de arquivo do Chrome (FileSystemHandle), então o
     explorador, os programas e os jogos funcionam sem mudar nada.
   - Papel de parede com foto fica em RyanOS/dados (no pendrive).
   - Tela cheia e desligar mexem na janela do programa.
   ===================================================================== */
const NATIVO = window.ryanNativo || null;
if (NATIVO) (() => {
  const junta = (a, b) => a ? a + '/' + b : b;
  const paiDe = rel => rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', ico: 'image/x-icon',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/ogg',
    mp4: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime', mkv: 'video/x-matroska',
    pdf: 'application/pdf', html: 'text/html', htm: 'text/html', txt: 'text/plain', css: 'text/css', js: 'text/javascript', json: 'application/json', md: 'text/markdown' };
  const tipo = n => MIME[ext(n)] || '';
  // o programa responde {ok} ou {erro, nome}: vira um erro com a mensagem certinha
  const chama = async pedido => {
    const r = await pedido;
    if (r && r.erro) { const e = new DOMException(r.erro, r.nome || 'UnknownError'); try { Object.defineProperty(e, 'ryan', { value: true }); } catch (x) {} throw e; }
    return r ? r.ok : undefined;
  };
  const naoAchei = n => new DOMException('Não achei "' + n + '".', 'NotFoundError');
  const confereNome = n => { if (typeof n !== 'string' || !n || n === '.' || n === '..' || /[\/\\]/.test(n)) throw new TypeError('Nome inválido: ' + n); };

  class Alca {
    constructor(rel, nome) { this._rel = rel; this.name = nome; }
    async queryPermission() { return 'granted'; }
    async requestPermission() { return 'granted'; }
    async isSameEntry(o) { return !!o && o.kind === this.kind && o._rel === this._rel; }
    async move(a, b) { // move(novoNome) ou move(pastaDestino, novoNome)
      const destino = typeof a === 'string' ? junta(paiDe(this._rel), a) : junta(a._rel, b || this.name);
      if (typeof a === 'string') confereNome(a); else if (b) confereNome(b);
      await chama(NATIVO.mover(this._rel, destino));
      this._rel = destino; this.name = destino.split('/').pop();
    }
  }
  class Pasta extends Alca {
    get kind() { return 'directory'; }
    async *entries() {
      const l = await chama(NATIVO.listar(this._rel));
      for (const [n, pasta] of l) { const r = junta(this._rel, n); yield [n, pasta ? new Pasta(r, n) : new Arquivo(r, n)]; }
    }
    async *values() { for await (const [, x] of this.entries()) yield x; }
    async *keys() { for await (const [n] of this.entries()) yield n; }
    [Symbol.asyncIterator]() { return this.entries(); }
    async getFileHandle(n, o = {}) {
      confereNome(n); const r = junta(this._rel, n), s = await chama(NATIVO.stat(r));
      if (s) { if (s.d) throw new DOMException('"' + n + '" é uma pasta.', 'TypeMismatchError'); return new Arquivo(r, n); }
      if (!o.create) throw naoAchei(n);
      await chama(NATIVO.gravar(r, new Uint8Array(0))); return new Arquivo(r, n);
    }
    async getDirectoryHandle(n, o = {}) {
      confereNome(n); const r = junta(this._rel, n), s = await chama(NATIVO.stat(r));
      if (s) { if (!s.d) throw new DOMException('"' + n + '" é um arquivo.', 'TypeMismatchError'); return new Pasta(r, n); }
      if (!o.create) throw naoAchei(n);
      await chama(NATIVO.criarPasta(r)); return new Pasta(r, n);
    }
    async removeEntry(n, o = {}) {
      confereNome(n); const r = junta(this._rel, n), s = await chama(NATIVO.stat(r));
      if (!s) throw naoAchei(n);
      if (s.d && !o.recursive && (await chama(NATIVO.listar(r))).length) throw new DOMException('A pasta não está vazia.', 'InvalidModificationError');
      await chama(NATIVO.apagar(r));
    }
    async resolve(o) {
      if (!o || typeof o._rel !== 'string') return null;
      if (o._rel === this._rel) return [];
      const base = this._rel ? this._rel + '/' : '';
      return o._rel.startsWith(base) ? o._rel.slice(base.length).split('/') : null;
    }
  }
  class Arquivo extends Alca {
    get kind() { return 'file'; }
    async getFile() {
      const s = await chama(NATIVO.stat(this._rel));
      if (!s || s.d) throw naoAchei(this.name);
      const bytes = await chama(NATIVO.ler(this._rel));
      return new File([bytes], this.name, { type: tipo(this.name), lastModified: s.m });
    }
    async createWritable(o = {}) {
      const eu = this; let partes = [], fim = false;
      if (o.keepExistingData) { try { partes.push(await this.getFile()); } catch (e) {} }
      return {
        async write(d) {
          if (fim) throw new TypeError('Já foi fechado.');
          if (d && typeof d === 'object' && !(d instanceof Blob) && !(d instanceof ArrayBuffer) && !ArrayBuffer.isView(d) && 'type' in d) {
            if (d.type === 'truncate') { if (!d.size) partes = []; return; }
            if (d.type !== 'write') return;
            d = d.data;
          }
          partes.push(d);
        },
        async truncate(n) { if (!n) partes = []; },
        async seek() {},
        async close() { if (fim) return; fim = true; const b = new Uint8Array(await new Blob(partes).arrayBuffer()); partes = []; await chama(NATIVO.gravar(eu._rel, b)); },
        async abort() { fim = true; partes = []; },
      };
    }
  }

  // ---------- o pendrive abre sozinho ----------
  let raizN = null;
  const raizNativa = async () => { if (!raizN) { let nome = 'Pendrive'; try { nome = (await NATIVO.info()).nome || nome; } catch (e) {} raizN = new Pasta('', nome); } return raizN; };
  const abrirRaiz = async () => { await usarRaiz(await raizNativa()); FS.salvo = null; atualizarDrive(); return true; };
  FS.api = true;
  window.showDirectoryPicker = () => raizNativa();
  lembrarPendrive = async () => { await abrirRaiz(); return 'ok'; };
  escolherPendrive = abrirRaiz;
  continuarPendrive = abrirRaiz;
  esquecerPendrive = async () => { aviso('No programa RD Gamer o pendrive fica sempre aberto.', 'info'); };

  // copiar dentro do pendrive: o programa copia direto (bem mais rápido em arquivos grandes)
  const copiarJS = copiarItem;
  copiarItem = async (src, destDir, nome, prog) => {
    if (src instanceof Alca && destDir instanceof Pasta) {
      confereNome(nome);
      const r = junta(destDir._rel, nome), s = await chama(NATIVO.stat(src._rel));
      const total = await chama(NATIVO.copiar(src._rel, r));
      if (prog) prog(total || 0);
      return s && s.d ? new Pasta(r, nome) : new Arquivo(r, nome);
    }
    return copiarJS(src, destDir, nome, prog);
  };

  // ---------- papel de parede com foto: fica em RyanOS/dados ----------
  const idbGetJS = idbGet, idbSetJS = idbSet;
  idbGet = async k => {
    if (k === 'raiz') return undefined;
    if (k === 'fundo-foto') { try { const b = await chama(NATIVO.dadosLer('fundo-foto')); return b ? new Blob([b]) : undefined; } catch (e) { return undefined; } }
    return idbGetJS(k);
  };
  idbSet = async (k, v) => {
    if (k === 'raiz') return;
    if (k === 'fundo-foto') {
      if (v === undefined) await chama(NATIVO.dadosApagar('fundo-foto'));
      else await chama(NATIVO.dadosGravar('fundo-foto', new Uint8Array(await new Blob([v]).arrayBuffer())));
      return;
    }
    return idbSetJS(k, v);
  };

  // ---------- tela cheia da janela do programa (funciona até com o controle) ----------
  alternarTelaCheia = () => NATIVO.telaCheia();
  NATIVO.aoTelaCheia(c => { window.__cheiaNativa = c; document.dispatchEvent(new Event('fullscreenchange')); });

  // ---------- fechar a janela (Alt+F4) passa pelo "Desligar" ----------
  NATIVO.aoPedirSair(() => desligar());
  // salva as configurações na hora, antes de qualquer coisa acontecer com o pendrive
  const salvarCfgJS = salvarCfg;
  salvarCfg = (...a) => { const r = salvarCfgJS(...a); try { NATIVO.salvarAgora(); } catch (e) {} return r; };
})();
