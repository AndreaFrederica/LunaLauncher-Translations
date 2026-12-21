// SPDX-License-Identifier: MPL-2.0
import { t } from '../ui-i18n.js?v=1';

export function showTranslations(container, changes, el, edit) {
  if (!changes.length) {
    container.replaceChildren(el('p', t('diff.noChanges'), 'empty'));
    return;
  }
  const workspace = el('div', null, 'workspace translation-review');
  const groups = el('aside', null, 'groups');
  groups.setAttribute('aria-label', t('diff.groupsAria'));
  const groupList = el('div', null, 'translation-groups');
  groups.append(el('h2', t('groups.heading')), groupList);
  const entries = el('section', null, 'entries');
  entries.setAttribute('aria-label', t('diff.entriesAria'));
  const filters = el('div', null, 'filters');
  const search = el('input');
  search.type = 'search';
  search.placeholder = t('entries.searchPlaceholder');
  search.setAttribute('aria-label', t('diff.searchAria'));
  filters.append(search);
  const list = el('div', null, 'entry-list');
  const pagination = el('footer', null, 'pagination');
  const range = el('span');
  const previousPage = el('button', '‹');
  const nextPage = el('button', '›');
  previousPage.setAttribute('aria-label', t('pagination.prev'));
  nextPage.setAttribute('aria-label', t('pagination.next'));
  pagination.append(range, previousPage, nextPage);
  entries.append(filters, list, pagination);
  const pane = el('section', null, 'editor');
  pane.setAttribute('aria-label', t('diff.paneAria'));
  workspace.append(groups, entries, pane);
  container.replaceChildren(workspace);

  const counts = new Map();
  for (const row of changes) counts.set(row.group, (counts.get(row.group) ?? 0) + 1);
  let group = '';
  let page = 0;
  const pageSize = 45;
  let activeRow;
  let activeButton;

  const label = row => {
    if (!row.proposed) return [t('diff.removed'), 'removed'];
    if (!row.previous) return [t('diff.addedEntry'), 'done'];
    if (!row.previous.values.some(value => value.trim()) && row.proposed.values.some(value => value.trim())) return [t('diff.addedTranslation'), 'done'];
    if (row.previous.unfinished !== row.proposed.unfinished
        && JSON.stringify(row.previous.values) === JSON.stringify(row.proposed.values)) return [t('diff.statusChanged'), 'unfinished'];
    return [t('diff.modified'), 'draft'];
  };

  function side(title, version, plural) {
    const box = el('section', null, 'translation-side');
    const titleEl = el('h3', title);
    const state = !version ? t('diff.noEntry') : !version.values.some(value => value.trim()) ? t('status.missing')
      : version.unfinished ? t('status.unfinished') : t('status.done');
    titleEl.append(el('span', state, 'pull-meta'));
    box.append(titleEl);
    const values = version?.values.length ? version.values : [''];
    for (const [index, value] of values.entries()) {
      if (plural) box.append(el('p', t('editor.pluralForm', { index: index + 1 }), 'pull-meta'));
      box.append(el('pre', value || '—', 'source-text'));
    }
    return box;
  }

  function select(row, button) {
    activeButton?.setAttribute('aria-pressed', 'false');
    activeRow = row;
    activeButton = button;
    pane.replaceChildren();
    if (!row) {
      pane.append(el('p', t('entries.none'), 'empty'));
      return;
    }
    button.setAttribute('aria-pressed', 'true');
    const [name, style] = label(row);
    const heading = el('div', null, 'editor-heading');
    heading.append(el('h2', row.group), el('span', name, 'status ' + style));
    const pair = el('div', null, 'translation-pair');
    pair.append(side(t('diff.oldTranslation'), row.previous, row.plural), side(t('diff.newTranslation'), row.proposed, row.plural));
    pane.append(heading, el('p', t('editor.source'), 'source-label'),
      el('pre', row.source ?? t('diff.noSource'), 'source-text'));
    if (row.note) pane.append(el('p', row.note, 'key-note'));
    pane.append(pair);
    if (edit && row.proposed && row.proposed.values.length) {
      const button = el('button', t('diff.editNew'), 'translation-edit');
      button.addEventListener('click', () => edit(row));
      pane.append(button);
    }
  }

  function renderEntries() {
    const term = search.value.trim().toLocaleLowerCase();
    const displayed = changes.filter(row => (!group || row.group === group)
      && (!term || [row.source, row.group, row.note, ...(row.previous?.values ?? []), ...(row.proposed?.values ?? [])]
        .some(value => value?.toLocaleLowerCase().includes(term))));
    const start = page * pageSize;
    const end = Math.min(start + pageSize, displayed.length);
    range.textContent = displayed.length ? `${start + 1}–${end} / ${displayed.length}` : t('entries.zeroCount');
    previousPage.disabled = page === 0;
    nextPage.disabled = end >= displayed.length;
    const fragment = document.createDocumentFragment();
    let selectedButton;
    for (const row of displayed.slice(start, end)) {
      const button = el('button', null, 'entry');
      const text = el('span');
      text.append(el('span', row.source || row.note || t('entries.emptySource'), 'entry-source'),
        el('span', row.group, 'entry-context'));
      const [name, style] = label(row);
      button.append(text, el('span', name, 'status ' + style));
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => select(row, button));
      if (!selectedButton || row === activeRow) selectedButton = { row, button };
      fragment.append(button);
    }
    list.replaceChildren(fragment);
    list.scrollTop = 0;
    select(selectedButton?.row, selectedButton?.button);
  }

  for (const [name, count] of [['', changes.length], ...counts]) {
    const button = el('button', null, 'group');
    button.append(el('span', name || t('groups.all')), el('span', count));
    button.setAttribute('aria-pressed', String(!name));
    button.addEventListener('click', () => {
      groupList.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      group = name;
      page = 0;
      renderEntries();
    });
    groupList.append(button);
  }
  search.addEventListener('input', () => { page = 0; renderEntries(); });
  previousPage.addEventListener('click', () => { page--; renderEntries(); });
  nextPage.addEventListener('click', () => { page++; renderEntries(); });
  renderEntries();
}
