// Formulário de pré-venda em 3 passos → Google Sheets (via Apps Script)
(function () {
  const form = document.getElementById('form-prevenda');
  if (!form) return;

  const SCRIPT_URL = ((window.AVESSA_CONFIG || {}).scriptUrl || '').trim();
  const passos = Array.from(form.querySelectorAll('.passo'));
  const marcas = Array.from(form.querySelectorAll('.progresso li'));
  const erro = document.getElementById('erro');
  const btnVoltar = document.getElementById('voltar');
  const btnAvancar = document.getElementById('avancar');
  const sucesso = document.getElementById('sucesso');
  const campoOutro = document.getElementById('pronome-outro');
  let passo = 1;

  document.getElementById('ano').textContent = new Date().getFullYear();
  document.getElementById('modo-aviso').textContent = SCRIPT_URL
    ? 'seus dados ficam só com a AVESSA'
    : 'modo demonstração — nada é enviado';

  // ---------- leitura dos campos ----------
  function valor(nome) {
    const el = form.elements[nome];
    if (!el) return '';
    if (el instanceof RadioNodeList) return el.value || '';
    return el.type === 'checkbox' ? el.checked : (el.value || '').trim();
  }
  function marcados(nome) {
    return Array.from(form.querySelectorAll('input[name="' + nome + '"]:checked')).map(function (i) { return i.value; });
  }
  function dados() {
    return {
      nome: valor('nome'),
      pronome: valor('pronome'),
      pronomeTexto: valor('pronomeTexto'),
      email: valor('email'),
      zap: valor('zap'),
      cidade: valor('cidade'),
      produto: 'Lenço para o deck',
      usos: marcados('usos'),
      deck: valor('deck'),
      quantidade: valor('quantidade'),
      faixa: valor('faixa'),
      relacao: valor('relacao'),
      origem: valor('origem'),
      desejo: valor('desejo'),
      aceite: form.elements.aceite.checked,
      site: valor('site'), // honeypot
      origemEnvio: location.hostname || 'local'
    };
  }
  function pronomeExibido(d) {
    if (!d.pronome || d.pronome === 'prefiro não dizer') return '';
    return d.pronome === 'outros' ? (d.pronomeTexto || 'outros') : d.pronome;
  }

  // ---------- validação por passo ----------
  function validar(n) {
    const d = dados();
    if (n === 1) {
      if (!d.nome) return ['Diga como podemos te chamar.', 'nome'];
      if (!/^\S+@\S+\.\S+$/.test(d.email)) return ['Confira o e-mail — parece incompleto.', 'email'];
    }
    if (n === 2) {
      if (!d.usos.length) return ['Conte pelo menos um jeito que você usaria o lenço.', 'usos'];
      if (!d.quantidade) return ['Diga quantos lenços você reservaria.', 'quantidade'];
      if (!d.faixa) return ['Escolha quanto pagaria por um lenço.', 'faixa'];
    }
    if (n === 3 && !d.aceite) return ['Marque o aceite para receber o aviso da pré-venda.', 'aceite'];
    return null;
  }

  // ---------- navegação ----------
  function mostrar(n, semFoco) {
    passo = n;
    passos.forEach(function (p) { p.hidden = Number(p.dataset.passo) !== n; });
    marcas.forEach(function (m, i) { m.classList.toggle('feito', i < n); });
    marcas.forEach(function (m, i) { m.toggleAttribute('aria-current', i === n - 1); });
    btnVoltar.hidden = n === 1;
    btnAvancar.textContent = n === 3 ? 'Garantir minha reserva' : 'Continuar →';
    btnAvancar.className = 'btn ' + (n === 3 ? 'btn--vermelho' : 'btn--escuro');
    erro.textContent = '';
    if (n === 3) atualizarResumo();
    const titulo = passos[n - 1].querySelector('h2');
    if (titulo && !semFoco) { titulo.tabIndex = -1; titulo.focus({ preventScroll: true }); }
  }

  function atualizarResumo() {
    const d = dados();
    const pr = pronomeExibido(d);
    document.getElementById('resumo-1').textContent =
      (d.nome || '—') + (pr ? ' (' + pr + ')' : '') + ' · ' + (d.email || '—');
    document.getElementById('resumo-2').textContent =
      'Lenço AVESSA × ' + (d.quantidade || '—') + ' · ' + (d.faixa || 'sem faixa') +
      (d.usos.length ? ' · ' + d.usos.join(', ').toLowerCase() : '');
  }

  btnVoltar.addEventListener('click', function () { mostrar(passo - 1); });

  form.addEventListener('change', function (e) {
    if (e.target.name === 'pronome') campoOutro.hidden = e.target.value !== 'outros';
    erro.textContent = '';
  });

  // Clicar de novo num pronome já marcado desmarca (campo opcional)
  form.querySelectorAll('input[name="pronome"]').forEach(function (r) {
    let estava = false;
    r.parentElement.addEventListener('pointerdown', function () { estava = r.checked; });
    r.parentElement.addEventListener('click', function (e) {
      if (estava && e.target === r) { r.checked = false; campoOutro.hidden = true; estava = false; }
    });
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const problema = validar(passo);
    if (problema) {
      erro.textContent = problema[0];
      const alvo = form.querySelector('[name="' + problema[1] + '"]');
      if (alvo) alvo.focus();
      return;
    }
    if (passo < 3) return mostrar(passo + 1);
    await enviar();
  });

  // ---------- envio ----------
  async function enviar() {
    const d = dados();
    btnAvancar.disabled = true;
    btnVoltar.disabled = true;
    btnAvancar.textContent = 'Enviando…';

    try {
      let resposta;
      if (!SCRIPT_URL) {
        // modo demonstração
        await new Promise(function (r) { setTimeout(r, 600); });
        resposta = { ok: true, reserva: String(100 + Math.floor(Math.random() * 400)).padStart(4, '0') };
      } else {
        const r = await fetch(SCRIPT_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita bloqueio de CORS
          body: JSON.stringify(d)
        });
        resposta = await r.json();
      }

      if (!resposta.ok) throw new Error(resposta.erro || 'Não foi possível salvar.');
      concluir(d, resposta);
    } catch (err) {
      erro.textContent = 'Não conseguimos enviar agora. Confira sua conexão e tente de novo. (' + err.message + ')';
      btnAvancar.textContent = 'Tentar de novo';
    } finally {
      btnAvancar.disabled = false;
      btnVoltar.disabled = false;
    }
  }

  function concluir(d, resposta) {
    document.getElementById('ok-reserva').textContent = resposta.reserva;
    document.getElementById('ok-nome').textContent = d.nome.split(' ')[0];
    document.getElementById('ok-email').textContent = d.email;
    document.getElementById('ok-lenco').textContent = d.usos.join(', ').toLowerCase();
    document.getElementById('ok-qtd').textContent = d.quantidade;
    document.getElementById('ok-faixa').textContent = d.faixa;
    form.hidden = true;
    sucesso.hidden = false;
    document.getElementById('ok-titulo').focus();
  }

  document.getElementById('nova').addEventListener('click', function () {
    form.reset();
    campoOutro.hidden = true;
    sucesso.hidden = true;
    form.hidden = false;
    mostrar(1);
  });

  mostrar(1, true);
})();
