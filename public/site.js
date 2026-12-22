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

  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const firstInvalid = [...contactForm.elements].find((field) => field.willValidate && !field.checkValidity());
    if (firstInvalid) {
      formStatus.textContent = 'Please complete the highlighted fields.';
      contactForm.classList.add('was-validated');
      firstInvalid.focus();
      return;
    }

    const data = Object.fromEntries(new FormData(contactForm));
    const subject = 'Website enquiry: ' + data.interest + ' (' + data.name + ')';
    const body = [
      'Name: ' + data.name,
      'Company: ' + data.company,
      'Designation: ' + data.designation,
      'Email: ' + data.email,
      'Phone: ' + (data.phone || 'Not given'),
      'Area of interest: ' + data.interest,
      '',
      data.message,
      '',
      'Consent to be contacted about this enquiry: Yes'
    ].join('\n');
    window.location.href = 'mailto:anirvedadvisory@zohomail.in?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    formStatus.textContent = 'Your email app should now open with the enquiry filled in. Press send there to reach us. If nothing opens, email anirvedadvisory@zohomail.in directly.';
    contactForm.classList.remove('was-validated');
  });
}
