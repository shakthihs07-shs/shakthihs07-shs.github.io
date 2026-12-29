// Joiner, mover, leaver demo: shows one of the three recorded plans.
const plans = document.querySelectorAll('#plans ul');
$('people').hidden = false;
$('people').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  press($('people'), b);
  plans.forEach(p => p.hidden = p.dataset.who !== b.dataset.who);
});
