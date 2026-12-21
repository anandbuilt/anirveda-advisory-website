const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');

function setMenu(open) {
  navigation.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

const contactForm = document.querySelector('#contact-form');

if (contactForm) {
  const formStatus = document.querySelector('#form-status');
  const submitButton = contactForm.querySelector('button[type="submit"]');

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const firstInvalid = [...contactForm.elements].find((field) => field.willValidate && !field.checkValidity());
    if (firstInvalid) {
      formStatus.textContent = 'Please complete the highlighted fields.';
      contactForm.classList.add('was-validated');
      firstInvalid.focus();
      return;
    }

    submitButton.disabled = true;
    formStatus.textContent = 'Sending your enquiry…';

    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(contactForm)))
      });
      const result = await response.json();
      formStatus.textContent = result.message;
      if (response.ok) {
        contactForm.reset();
        contactForm.classList.remove('was-validated');
      }
    } catch {
      formStatus.textContent = 'The enquiry could not be sent. Please try again, or email us directly.';
    } finally {
      submitButton.disabled = false;
    }
  });
}
