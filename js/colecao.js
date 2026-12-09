// Abas da coleção (joias / baralhos / incensos)
(function () {
  const abas = Array.from(document.querySelectorAll('.aba'));
  if (!abas.length) return;

  function selecionar(aba, focar) {
    abas.forEach(function (a) {
      const ativa = a === aba;
      a.setAttribute('aria-selected', String(ativa));
      a.tabIndex = ativa ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = !ativa;
    });
    if (focar) aba.focus();
  }

  abas.forEach(function (aba, i) {
    aba.addEventListener('click', function () { selecionar(aba); });
    // Setas do teclado entre as abas
    aba.addEventListener('keydown', function (e) {
      let alvo = null;
      if (e.key === 'ArrowRight') alvo = abas[(i + 1) % abas.length];
      if (e.key === 'ArrowLeft') alvo = abas[(i - 1 + abas.length) % abas.length];
      if (e.key === 'Home') alvo = abas[0];
      if (e.key === 'End') alvo = abas[abas.length - 1];
      if (alvo) { e.preventDefault(); selecionar(alvo, true); }
    });
  });

  // Links do menu (joias, baralhos, incensos) já abrem a aba certa
  document.querySelectorAll('[data-aba]').forEach(function (link) {
    link.addEventListener('click', function () {
      const aba = document.getElementById('aba-' + link.dataset.aba);
      if (aba) selecionar(aba);
    });
  });

  const ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();
