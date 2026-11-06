// Shipped: every credit in a dialog. A search result can also open it through the address.
const credits = document.querySelector('.credits');

if (credits) {
  const opener = document.querySelector('[data-credits-open]');

  function open() {
    if (!credits.open && !document.querySelector('dialog[open]')) credits.showModal();
  }

  function fromAddress() {
    if (location.hash === `#${credits.id}`) open();
  }

  opener.hidden = false;
  opener.addEventListener('click', open);
  addEventListener('hashchange', fromAddress);
  fromAddress();

  // The dialog fills its own box, so a click landing on the dialog itself is the backdrop.
  credits.addEventListener('click', (event) => {
    if (event.target === credits) credits.close();
  });
  credits.addEventListener('close', () => {
    if (location.hash === `#${credits.id}`) history.replaceState(null, '', location.pathname + location.search);
  });
}
