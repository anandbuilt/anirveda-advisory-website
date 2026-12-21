const topicDescriptions = {
  'digital-transformation': 'Connect digital investment to business priorities across strategy, AI, cloud, cybersecurity and process improvement.',
  'digital-strategy': 'Set digital priorities, identify capability gaps and build a roadmap tied to measurable business outcomes.',
  ai: 'Identify promising AI use cases and define the data, oversight and adoption needed to put them into practice.',
  cloud: 'Assess existing systems and plan a phased move to cloud services around business needs, cost and resilience.',
  cybersecurity: 'Prioritize security and resilience improvements around the systems, information and business processes that matter most.',
  process: 'Map how work flows today, identify friction and design simpler processes with clear ownership.',
  'go-to-market-planning': 'Assess where to compete, how to position the offer and what it takes to launch or expand.',
  opportunity: 'Assess customer needs, market conditions, competition and demand before committing to an opportunity.',
  gtm: 'Define target customers, positioning, pricing considerations and routes to market.',
  launch: 'Set launch priorities and timelines, prepare sales and delivery teams, and decide how to measure early results.',
  expansion: 'Evaluate new segments or markets and plan entry around local customer needs, channels and operating requirements.',
  'change-management': 'Plan how people will understand, support and adopt a change as it moves from decision to delivery.',
  change: 'Assess the impact of change and set out the communications, training and support teams will need.',
  stakeholders: 'Identify who is affected, listen to their concerns and choose ways to involve them throughout the change.',
  alignment: 'Help leaders agree on the outcomes, responsibilities and decisions needed to guide a change consistently.',
  adoption: 'Support teams as they adopt new tools and practices, and track usage to see where additional help is needed.',
  manufacturing: 'Explore transformation across operations, supply chains and workforce adoption, from process improvement to new digital capabilities.',
  technology: 'Explore digital strategy, portfolio positioning and market expansion for technology and IT services businesses.',
  healthcare: 'Explore process improvement, technology adoption and change planning in healthcare organizations.',
  professional: 'Explore service positioning, delivery improvement and digital adoption in professional services firms.',
  'insight-digital': 'Begin with the business problem. Define what success would look like, then prioritize the technology and process changes most likely to help.',
  'insight-gtm': 'Test demand with a clearly defined customer segment. What you learn can guide positioning, channels and the launch sequence.',
  'insight-change': 'Track whether people are using the new process alongside whether training has been delivered. Look for barriers that teams can address early.'
};

const topicPanel = document.querySelector('#topic-panel');
const topicLinks = [...document.querySelectorAll('[data-topic]')];

function showTopic(link) {
  document.querySelector('#topic-title').textContent = link.textContent.trim();
  document.querySelector('#topic-description').textContent = topicDescriptions[link.dataset.topic];
  topicPanel.showModal();
}

for (const link of topicLinks) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showTopic(link);
  });
}

const queryTopic = new URLSearchParams(location.search).get('topic');
const initialTopic = topicLinks.find((link) => link.dataset.topic === queryTopic);
if (initialTopic) {
  showTopic(initialTopic);
  topicPanel.addEventListener('close', () => {
    const url = new URL(location.href);
    url.searchParams.delete('topic');
    history.replaceState(null, '', url);
    initialTopic.focus();
  }, { once: true });
}

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
const navigationLinks = [...navigation.querySelectorAll('a')];

function setMenu(open) {
  navigation.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

function updateCurrentSection() {
  const currentPath = location.pathname === '/index.html' ? '/' : location.pathname;
  const sectionHash = location.hash || '#home';
  for (const link of navigationLinks) {
    const linkPath = link.pathname === '/index.html' ? '/' : link.pathname;
    if (linkPath === currentPath && link.hash === sectionHash) {
      link.setAttribute('aria-current', 'location');
    } else if (linkPath === currentPath && !link.hash) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !navigation.classList.contains('is-open')) return;

  setMenu(false);
  if (link.pathname !== location.pathname || !link.hash) return;
  const section = document.getElementById(link.hash.slice(1));
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});
window.addEventListener('hashchange', updateCurrentSection);
updateCurrentSection();

const contactPanel = document.querySelector('#contact-panel');
const contactForm = document.querySelector('#contact-form');

if (contactForm) {
  const formStatus = document.querySelector('#form-status');
  const submitButton = contactForm.querySelector('button[type="submit"]');

  for (const button of document.querySelectorAll('[data-open-contact]')) {
    button.addEventListener('click', () => contactPanel.showModal());
  }

  const contactUrl = new URL(location.href);
  if (contactUrl.searchParams.get('contact') === '1') {
    contactUrl.searchParams.delete('contact');
    history.replaceState(null, '', contactUrl);
    if (topicPanel.open) topicPanel.close();
    contactPanel.showModal();
  }

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    formStatus.textContent = 'Saving your inquiry…';

    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(contactForm)))
      });
      const result = await response.json();
      formStatus.textContent = result.message;
      if (response.ok) contactForm.reset();
    } catch {
      formStatus.textContent = 'The inquiry could not be saved. Please try again.';
    } finally {
      submitButton.disabled = false;
    }
  });
}
