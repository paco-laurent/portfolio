const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const root = resolve(__dirname, '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const script = readFileSync(resolve(root, 'script.js'), 'utf8');

const cards = Array.from(html.matchAll(
  /data-project="([^"]+)"[^>]*>\s*<img[^>]*\bsrc="([^"]+)"[^>]*>\s*<h3>([^<]+)<\/h3>\s*<p[^>]*>([^<]+)<\/p>\s*<div class="project-card__tags">([\s\S]*?)<\/div>/g
), ([, id, image, title, description, tags]) => ({
  id, image, title, description,
  tags: Array.from(tags.matchAll(/class="tag">([^<]+)<\/span>/g), match => match[1])
}));

function element() {
  const attributes = new Map();
  const classes = new Set();

  return {
    handlers: {},
    addEventListener(type, handler) {
      this.handlers[type] = handler;
    },
    getAttribute(name) {
      return attributes.get(name) ?? null;
    },
    setAttribute(name, value) {
      attributes.set(name, value);
    },
    classList: {
      contains: name => classes.has(name),
      add: name => classes.add(name),
      remove: name => classes.delete(name),
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      }
    }
  };
}

function portfolio({
  preference = null,
  storageError,
  respond = () => assert.fail('Unexpected simulated request')
} = {}) {
  const ids = [
    'year', 'navToggle', 'navMenu', 'navToggleLabel', 'themeToggle',
    'contactForm', 'formNote', 'projectModal', 'modalOverlay', 'modalClose', 'modalBody'
  ];
  const elements = Object.fromEntries(ids.map(id => [id, element()]));
  const cardNodes = cards.map(({ id }) => ({ ...element(), dataset: { project: id } }));
  const submitButton = { disabled: false };
  const requests = [];
  let resets = 0;
  let storedTheme = preference;

  const form = Object.assign(elements.contactForm, {
    action: 'mock://contact',
    querySelector(selector) {
      assert.equal(selector, 'button[type="submit"]');
      return submitButton;
    },
    reset() {
      resets++;
    }
  });
  const document = {
    ...element(),
    documentElement: element(),
    getElementById: id => elements[id] ?? null,
    querySelectorAll(selector) {
      assert.equal(selector, '.project-card');
      return cardNodes;
    }
  };
  const context = {
    document,
    FormData: class {
      constructor(selectedForm) {
        this.form = selectedForm;
      }
    },
    fetch(url, options) {
      requests.push({ url, options });
      return respond();
    }
  };

  Object.defineProperty(context, 'localStorage', {
    get() {
      if (storageError === 'access') throw new Error('Storage unavailable');
      return {
        getItem(key) {
          assert.equal(key, 'theme');
          if (storageError === 'read') throw new Error('Storage read denied');
          return storedTheme;
        },
        setItem(key, value) {
          assert.equal(key, 'theme');
          if (storageError === 'write') throw new Error('Storage write denied');
          storedTheme = value;
        }
      };
    }
  });

  // Run the real portfolio script against a minimal DOM and a stubbed fetch.
  runInNewContext(script, context, { filename: 'script.js' });

  return {
    elements, document, cardNodes, submitButton, requests,
    get savedTheme() { return storedTheme; },
    get resets() { return resets; },
    submit: event => form.handlers.submit(event)
  };
}

function cancelableEvent(properties = {}) {
  return {
    ...properties,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    }
  };
}

test('HTML anchors and local resources resolve', () => {
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]);
  assert.equal(new Set(ids).size, ids.length);

  for (const [, target] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (target.startsWith('#')) assert.ok(ids.includes(target.slice(1)), target);
    else if (!/^[a-z][a-z\d+.-]*:|^\/\//i.test(target)) {
      assert.ok(existsSync(resolve(root, target.split(/[?#]/)[0])), target);
    }
  }
  for (const [, target] of html.matchAll(/\saria-controls="([^"]+)"/g)) {
    assert.ok(ids.includes(target), target);
  }
  assert.match(html, /id="formNote"\s+role="status"/);
});

test('the mobile menu keeps its label and expanded state in sync', () => {
  const { elements: { navToggle, navMenu, navToggleLabel } } = portfolio();

  navToggle.handlers.click();
  assert.equal(navToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(navToggleLabel.textContent, 'Fermer le menu');
  assert.ok(navMenu.classList.contains('is-open'));

  navMenu.handlers.click({ target: { closest: () => null } });
  assert.equal(navToggle.getAttribute('aria-expanded'), 'true');

  navMenu.handlers.click({ target: { closest: () => ({}) } });
  assert.equal(navToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(navToggleLabel.textContent, 'Ouvrir le menu');
  assert.ok(!navMenu.classList.contains('is-open'));
});

for (const [description, options, expected] of [
  ['unset', {}, 'dark'],
  ['saved light', { preference: 'light' }, 'light'],
  ['saved dark', { preference: 'dark' }, 'dark'],
  ['invalid', { preference: 'sepia' }, 'dark'],
  ['storage unavailable', { storageError: 'access' }, 'dark'],
  ['storage read denied', { storageError: 'read' }, 'dark'],
  ['storage write denied', { preference: 'light', storageError: 'write' }, 'light']
]) {
  test('theme: ' + description, () => {
    const page = portfolio(options);
    const getTheme = () => page.document.documentElement.getAttribute('data-theme');
    assert.equal(getTheme(), expected);

    const next = expected === 'dark' ? 'light' : 'dark';
    page.elements.themeToggle.handlers.click();
    assert.equal(getTheme(), next);
    assert.equal(page.savedTheme, ['access', 'write'].includes(options.storageError)
      ? options.preference ?? null
      : next);
    assert.equal(typeof page.elements.contactForm.handlers.submit, 'function');
    assert.ok(page.cardNodes.every(card => typeof card.handlers.click === 'function'));
  });
}

test('the eight cards open the matching project by click, Enter and Space', () => {
  assert.deepEqual(cards.map(card => card.id).sort(), [
    'gestion-tournois', 'installation-poste', 'jeu-de-plateau', 'macrotrack', 'musical-puzzle',
    'site-web-statique', 'visualisation-donnees', 'visualisation-graphe'
  ]);
  assert.equal(new Set(cards.map(card => card.title)).size, 8);

  const page = portfolio();
  const { projectModal, modalBody, modalClose, modalOverlay } = page.elements;
  const inputs = [
    [null, () => modalClose.handlers.click()],
    ['Enter', () => modalOverlay.handlers.click()],
    [' ', () => page.document.handlers.keydown({ key: 'Escape' })]
  ];

  for (const [index, card] of cards.entries()) {
    for (const [key, close] of inputs) {
      const node = page.cardNodes[index];
      if (key === null) {
        node.handlers.click();
      } else {
        const event = cancelableEvent({ key });
        node.handlers.keydown(event);
        assert.equal(event.defaultPrevented, true);
      }

      assert.equal(projectModal.getAttribute('aria-hidden'), 'false', card.id);
      assert.ok(projectModal.classList.contains('is-open'));
      assert.ok(modalBody.innerHTML.includes('<h2>' + card.title + '</h2>'), card.id);
      assert.ok(modalBody.innerHTML.includes('src="' + card.image + '"'), card.id);
      assert.ok(modalBody.innerHTML.includes('>' + card.description + '</p>'), card.id);
      assert.deepEqual(
        Array.from(modalBody.innerHTML.matchAll(/class="tag">([^<]+)<\/span>/g), match => match[1]),
        card.tags
      );

      close();
      assert.equal(projectModal.getAttribute('aria-hidden'), 'true');
      assert.ok(!projectModal.classList.contains('is-open'));
    }
  }
});

test('contact blocks a duplicate while pending and resets after success', async () => {
  let complete;
  const response = new Promise(resolve => { complete = resolve; });
  const page = portfolio({ respond: () => response });
  const event = cancelableEvent();
  const pending = page.submit(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(page.submitButton.disabled, true);
  assert.match(page.elements.formNote.textContent, /^Envoi en cours/);

  const duplicate = cancelableEvent();
  await page.submit(duplicate);
  assert.equal(duplicate.defaultPrevented, true);
  assert.equal(page.requests.length, 1);
  const [{ url, options }] = page.requests;
  assert.equal(url, page.elements.contactForm.action);
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Accept, 'application/json');
  assert.equal(options.body.form, page.elements.contactForm);

  complete({ ok: true });
  await pending;
  assert.equal(page.resets, 1);
  assert.equal(page.submitButton.disabled, false);
  assert.match(page.elements.formNote.textContent, /^Message envoyé/);
});

for (const [description, respond, expected] of [
  ['HTTP with error details', async () => ({
    ok: false,
    json: async () => ({ errors: [{ message: 'Test HTTP error' }] })
  }), /^Erreur : Test HTTP error$/],
  ['HTTP without JSON', async () => ({
    ok: false,
    json: async () => { throw new Error('Not JSON'); }
  }), /^Erreur : impossible/],
  ['network error', async () => { throw new Error('Offline'); }, /^Erreur réseau/]
]) {
  test('contact preserves the form and unlocks after ' + description, async () => {
    const page = portfolio({ respond });
    await page.submit(cancelableEvent());
    assert.equal(page.requests.length, 1);
    assert.equal(page.resets, 0);
    assert.equal(page.submitButton.disabled, false);
    assert.match(page.elements.formNote.textContent, expected);
  });
}

test('MacroTrack appears first with four local screenshots and no external links', () => {
  assert.equal(cards[0].id, 'macrotrack');
  const page = portfolio();
  page.cardNodes[0].handlers.click();
  const content = page.elements.modalBody.innerHTML;
  assert.match(content, /class="project-gallery"/);
  const images = Array.from(content.matchAll(/<img[^>]*src="([^"]+)"/g), match => match[1]);
  assert.deepEqual(images, [
    'assets/macrotrack-accueil.jpeg',
    'assets/macrotrack-journal.jpeg',
    'assets/macrotrack-aliments.jpeg',
    'assets/macrotrack-statistiques.jpeg'
  ]);
  images.forEach(image => assert.ok(existsSync(resolve(root, image)), image));
  assert.doesNotMatch(content, /<a\b|[–—]/);
});

test('the page requests a fresh project script and opens MacroTrack from its image and text', () => {
  assert.match(html, /<script src="script\.js\?v=[\w.-]+"><\/script>/);
  const page = portfolio();
  const card = page.cardNodes[0];
  for (const tagName of ['IMG', 'H3', 'P', 'SPAN']) {
    card.handlers.click({ target: { tagName }, currentTarget: card });
    assert.equal(page.elements.projectModal.getAttribute('aria-hidden'), 'false');
    assert.match(page.elements.modalBody.innerHTML, /<h2>MacroTrack<\/h2>/);
    page.elements.modalClose.handlers.click();
  }
});
