// Projects: narrows the list by engine and discipline, and keeps the choice in the address so the
// view can be linked. Without this script the form stays hidden and every project shows.
const form = document.querySelector('[data-filters]');

if (form) {
  const cards = [...document.querySelectorAll('.roster-all .card')];
  const names = [...new Set([...form.querySelectorAll('input')].map((input) => input.name))];
  const status = form.querySelector('[data-filter-status]');
  const clear = form.querySelector('[data-filter-clear]');

  function apply() {
    const chosen = names.filter((name) => form.elements[name].value);
    const params = new URLSearchParams(location.search);
    names.forEach((name) => params.delete(name));
    chosen.forEach((name) => params.set(name, form.elements[name].value));
    const query = params.toString();
    history.replaceState(null, '', `${location.pathname}${query && `?${query}`}${location.hash}`);

    cards.forEach((card) => {
      card.hidden = !chosen.every((name) => (card.dataset[name] ?? '').split(' ').includes(form.elements[name].value));
    });
    const shown = cards.filter((card) => !card.hidden).length;
    const noun = cards.length === 1 ? 'project' : 'projects';
    status.textContent = shown === 0 ? 'No projects match these filters.'
      : chosen.length ? `${shown} of ${cards.length} ${noun}` : `${cards.length} ${noun}`;
    clear.hidden = !chosen.length;
  }

  // An unknown value in the address matches no radio, so it leaves that group on All.
  const params = new URLSearchParams(location.search);
  names.forEach((name) => {
    if (params.has(name)) form.elements[name].value = params.get(name);
  });

  form.addEventListener('change', apply);
  form.addEventListener('submit', (event) => event.preventDefault());
  clear.addEventListener('click', () => {
    form.reset();
    apply();
    form.querySelector('input').focus(); // The button that held focus has just hidden itself.
  });
  form.hidden = false;
  apply();
}
