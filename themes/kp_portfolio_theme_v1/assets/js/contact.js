// Sends the contact form in place. With no provider set in hugo.toml, opens the visitor's email app instead.
const SEND_MS = 15000; // A provider that hangs counts as a failed send.
const CAPTCHA_URL = 'https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&onload=contactCaptchaReady';
const CAPTCHA_WIDTH = 303; // The normal widget's fixed width. Narrower forms get the compact one.
const form = document.querySelector('.contact-form');

if (form) {
  const status = form.querySelector('.contact-status');
  const button = form.querySelector('button');
  const captcha = form.querySelector('.contact-captcha');
  const { endpoint, email } = form.dataset;
  let widget;

  // hCaptcha can't restyle a live widget, so a theme change swaps it for a new one.
  function renderCaptcha() {
    if (widget !== undefined) hcaptcha.remove(widget);
    widget = hcaptcha.render(captcha, {
      sitekey: captcha.dataset.sitekey,
      theme: document.documentElement.dataset.theme,
      size: captcha.clientWidth < CAPTCHA_WIDTH ? 'compact' : 'normal',
    });
  }

  if (captcha) {
    captcha.hidden = false;
    window.contactCaptchaReady = () => {
      renderCaptcha();
      new MutationObserver(renderCaptcha).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    };
    const script = document.createElement('script');
    script.src = CAPTCHA_URL;
    script.async = true;
    document.head.append(script);
  }

  function handOff(data) {
    const subject = encodeURIComponent(`${form.dataset.subject} from ${data.get('name')}`);
    const body = encodeURIComponent(`${data.get('message')}\n\n${data.get('name')} <${data.get('email')}>`);
    status.textContent = `Opening your email app. If nothing opens, write to ${email}.`;
    location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  }

  async function send(data) {
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        signal: AbortSignal.timeout(SEND_MS),
      });
      const result = await response.json();
      if (!response.ok || result.success === false) throw new Error(result.message);
      form.reset();
      status.textContent = 'Message sent. Thanks for writing!';
    } catch {
      status.textContent = `That didn’t send, and your message is still here. Try again${email ? `, or write to ${email}` : ''}.`;
    }
    if (captcha) hcaptcha.reset(widget); // Each pass is good for one send, even a failed one.
    button.disabled = false;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (button.disabled) return; // Already sending.
    const data = new FormData(form);
    if (data.get('botcheck')) return;
    data.delete('botcheck');
    if (captcha && !data.get('h-captcha-response')) {
      status.textContent = `Complete the captcha first${email ? `, or write to ${email}` : ''}.`;
      return;
    }
    if (endpoint) send(data);
    else handOff(data);
  });
}
