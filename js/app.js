/* Loads data/menu.json, renders it, filters it.
   Classic script on purpose: it still runs over file:// and can show the error panel.
   JSON values reach the DOM only through textContent and setAttribute on fixed names. */
(() => {
  'use strict';

  const ALL = 'all';
  const ALL_LABEL = 'Të gjitha';

  const ui = {
    nav: document.getElementById('category-nav'),
    tabs: document.getElementById('category-list'),
    search: document.getElementById('search'),
    input: document.getElementById('search-input'),
    clear: document.getElementById('search-clear'),
    reset: document.getElementById('reset-search'),
    menu: document.getElementById('menu'),
    empty: document.getElementById('no-results'),
    error: document.getElementById('load-error'),
  };

  const state = { category: ALL, query: '' };
  const sections = [];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function withRole(node, role) {
    node.setAttribute('role', role);
    return node;
  }

  function fold(text) {
    return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  }

  function searchText(category, item) {
    return fold([category.title, item.name, item.ingredients || '', ...item.searchTerms].join(' '));
  }

  /* Explicit table roles: CSS grid on rows can drop native table semantics. */
  function pizzaRow(cells) {
    const row = withRole(el('div', 'pizza-row'), 'row');
    row.append(...cells);
    return row;
  }

  function cell(role, className, child) {
    const node = withRole(el('div', className), role);
    if (child) node.append(child);
    return node;
  }

  function buildPizzaTable(category, titleId) {
    const table = withRole(el('div', 'pizza-table'), 'table');
    table.setAttribute('aria-labelledby', titleId);

    const headers = category.columnHeaders;
    const head = withRole(el('div', 'pizza-head'), 'rowgroup');
    head.append(pizzaRow([
      cell('columnheader', 'cell-number', el('span', null, headers.number)),
      cell('columnheader', 'cell-name', el('span', null, headers.name)),
      cell('columnheader', 'cell-ingredients', el('span', null, headers.ingredients)),
      ...category.variants.map((variant) =>
        cell('columnheader', `cell-${variant.id}`, el('span', null, variant.label))),
    ]));

    const body = withRole(el('div'), 'rowgroup');
    const entries = category.items.map((item) => {
      const prices = category.variants.map((variant) => {
        const price = item.prices.find((candidate) => candidate.variantId === variant.id);
        return cell('cell', `cell-${variant.id}`, el('span', 'price-pill', price.display));
      });
      const name = cell('rowheader', 'cell-name leader', el('span', 'item-name', item.name));
      const row = pizzaRow([
        cell('cell', 'cell-number', el('span', 'item-number', item.displayNumber)),
        name,
        cell('cell', 'cell-ingredients leader', el('span', 'item-ingredients', item.ingredients)),
        ...prices,
      ]);
      row.dataset.itemId = item.id;
      body.append(row);
      return { node: row, text: searchText(category, item) };
    });

    table.append(head, body);
    return { node: table, entries };
  }

  function buildList(category) {
    const numbered = category.items.some((item) => item.displayNumber !== null);
    const list = el('ul', numbered ? 'numbered' : null);

    const entries = category.items.map((item) => {
      const row = el('li', 'item');
      row.dataset.itemId = item.id;
      if (numbered) row.append(el('span', 'item-number', item.displayNumber));

      const name = el('span', 'leader');
      name.append(el('span', 'item-name', item.name));
      row.append(name, el('span', 'item-price', item.prices[0].display));

      if (item.ingredients) row.append(el('span', 'item-ingredients', item.ingredients));
      list.append(row);
      return { node: row, text: searchText(category, item) };
    });

    return { node: list, entries };
  }

  function buildSection(category) {
    const section = el('section', 'menu-section');
    const title = el('h2', 'section-title');
    title.id = `title-${category.id}`;
    title.append(el('span', null, category.title));
    section.setAttribute('aria-labelledby', title.id);

    const content = category.variants
      ? buildPizzaTable(category, title.id)
      : buildList(category);

    section.append(title, content.node);
    return { id: category.id, node: section, entries: content.entries };
  }

  function buildTab(id, label) {
    const button = el('button', 'category-tab', label);
    button.type = 'button';
    button.dataset.category = id;
    button.setAttribute('aria-pressed', String(id === state.category));
    return button;
  }

  function applyFilters() {
    const tokens = fold(state.query).split(/[\s,]+/).filter(Boolean);
    let total = 0;

    for (const section of sections) {
      const inCategory = state.category === ALL || state.category === section.id;
      let visible = 0;
      for (const entry of section.entries) {
        const match = inCategory && tokens.every((token) => entry.text.includes(token));
        entry.node.hidden = !match;
        if (match) visible += 1;
      }
      section.node.hidden = visible === 0;
      total += visible;
    }

    ui.empty.hidden = total > 0;
    ui.clear.hidden = state.query === '';
  }

  /* After a filter change, bring the start of the list back under the sticky nav. */
  function scrollToListStart() {
    const start = ui.nav.previousElementSibling.getBoundingClientRect().bottom + window.scrollY;
    if (window.scrollY > start) window.scrollTo(0, start);
  }

  function selectCategory(id) {
    state.category = id;
    for (const tab of ui.tabs.children) {
      tab.setAttribute('aria-pressed', String(tab.dataset.category === id));
    }
    applyFilters();
    scrollToListStart();
  }

  function setQuery(value) {
    state.query = value.trim();
    applyFilters();
  }

  function clearSearch() {
    ui.input.value = '';
    setQuery('');
    ui.input.focus();
  }

  function render(data) {
    const built = data.categories.map(buildSection);
    sections.push(...built);

    ui.tabs.append(
      buildTab(ALL, ALL_LABEL),
      ...data.categories.map((category) => buildTab(category.id, category.title)),
    );
    ui.menu.append(...built.map((section) => section.node));
    ui.search.hidden = false;

    ui.tabs.addEventListener('click', (event) => {
      const tab = event.target.closest('.category-tab');
      if (tab) selectCategory(tab.dataset.category);
    });
    ui.input.addEventListener('input', () => setQuery(ui.input.value));
    ui.clear.addEventListener('click', clearSearch);
    ui.reset.addEventListener('click', clearSearch);

    setQuery(ui.input.value);
  }

  async function init() {
    try {
      const response = await fetch('data/menu.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      render(await response.json());
    } catch (error) {
      ui.nav.hidden = true;
      ui.search.hidden = true;
      ui.menu.replaceChildren();
      ui.error.hidden = false;
      console.error(error);
    }
  }

  init();
})();
