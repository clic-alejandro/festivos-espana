import { buildMonthGrid, indexHolidaysByDate, isoDate, uniqueHolidayKinds } from './calendar.js';
import { LANGUAGES, getLanguage, t } from './i18n.js';
import { publishedCalendarProvider } from './provider.js';

const provider = publishedCalendarProvider;
const now = new Date();
const currentYear = now.getFullYear();
const supportedYears = [currentYear - 1, currentYear, currentYear + 1];
const STORAGE_KEY = 'festivos-espana-selection-v1';
const RECENT_LOCATIONS_KEY = 'festivos-espana-recent-locations-v1';
const DEFAULT_SELECTION = {
  year: currentYear,
  communitySlug: 'mad',
  provinceSlug: 'madrid',
  municipalitySlug: 'madrid',
  language: 'es',
};

const elements = {
  openFilters: document.querySelector('#open-filters'),
  goToday: document.querySelector('#go-today'),
  closeFilters: document.querySelector('#close-filters'),
  cancelFilters: document.querySelector('#cancel-filters'),
  filterOverlay: document.querySelector('#filter-overlay'),
  filtersForm: document.querySelector('#filters-form'),
  applyFilters: document.querySelector('#filters-form button[type="submit"]'),
  yearSelect: document.querySelector('#year-select'),
  communitySelect: document.querySelector('#community-select'),
  provinceSelect: document.querySelector('#province-select'),
  municipalitySelect: document.querySelector('#municipality-select'),
  municipalitySearch: document.querySelector('#municipality-search'),
  municipalityCount: document.querySelector('#municipality-count'),
  quickLocations: document.querySelector('#quick-locations'),
  recentLocationsList: document.querySelector('#recent-locations-list'),
  languageSelect: document.querySelector('#language-select'),
  previousMonth: document.querySelector('#previous-month'),
  nextMonth: document.querySelector('#next-month'),
  monthTitle: document.querySelector('#month-title'),
  regionTitle: document.querySelector('#region-title'),
  weekdays: document.querySelector('#weekdays'),
  calendarCard: document.querySelector('.calendar-card'),
  calendarGrid: document.querySelector('#calendar-grid'),
  detailOverlay: document.querySelector('#detail-overlay'),
  detailDate: document.querySelector('#detail-date'),
  detailTitle: document.querySelector('#detail-title'),
  detailContent: document.querySelector('#detail-content'),
  closeDetail: document.querySelector('#close-detail'),
  installCard: document.querySelector('#install-card'),
  installCopy: document.querySelector('#install-copy'),
  installApp: document.querySelector('#install-app'),
  dismissInstall: document.querySelector('#dismiss-install'),
  toast: document.querySelector('#toast'),
};

const state = {
  selection: loadSelection(),
  draft: null,
  displayedDate: new Date(currentYear, now.getMonth(), 1),
  communities: [],
  provinces: [],
  municipalities: [],
  recentLocations: loadRecentLocations(),
  calendar: null,
  holidaysByDate: new Map(),
  deferredInstallPrompt: null,
};

init();

async function init() {
  populateStaticSelects();
  applyTranslations();
  bindEvents();
  registerServiceWorker();
  try {
    await hydrateSelection(state.selection);
    await loadCalendar();
    rememberCurrentLocation();
  } catch {
    showToast(t(state.selection.language, 'loadError'));
  }
  render();
}

function loadSelection() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) {
      return { ...DEFAULT_SELECTION, ...saved };
    }
  } catch {
    // Ignore invalid stored values and use defaults.
  }

  return { ...DEFAULT_SELECTION };
}

function saveSelection() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.selection));
}

function loadRecentLocations() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_LOCATIONS_KEY));
    return Array.isArray(saved) ? saved.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentLocations() {
  localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(state.recentLocations));
}

function populateStaticSelects() {
  elements.yearSelect.innerHTML = supportedYears
    .map((year) => `<option value="${year}">${year}</option>`)
    .join('');

  elements.languageSelect.innerHTML = LANGUAGES
    .map((language) => `<option value="${language.code}">${language.label}</option>`)
    .join('');
}

function bindEvents() {
  elements.openFilters.addEventListener('click', openFilters);
  elements.goToday.addEventListener('click', goToCurrentMonth);
  elements.closeFilters.addEventListener('click', closeFilters);
  elements.cancelFilters.addEventListener('click', closeFilters);

  elements.filterOverlay.addEventListener('click', (event) => {
    if (!event.target.closest('.floating-panel')) {
      closeFilters();
    }
  });

  elements.yearSelect.addEventListener('change', async () => {
    state.draft.year = Number(elements.yearSelect.value);
    await refreshDraftCommunities();
  });

  elements.communitySelect.addEventListener('change', async () => {
    state.draft.communitySlug = elements.communitySelect.value;
    await refreshDraftProvinces();
  });

  elements.provinceSelect.addEventListener('change', async () => {
    state.draft.provinceSlug = elements.provinceSelect.value;
    await refreshDraftMunicipalities();
  });

  elements.municipalitySelect.addEventListener('change', () => {
    state.draft.municipalitySlug = elements.municipalitySelect.value;
  });

  elements.municipalitySearch.addEventListener('input', () => {
    filterMunicipalities(elements.municipalitySearch.value);
  });

  elements.languageSelect.addEventListener('change', () => {
    state.draft.language = elements.languageSelect.value;
  });

  elements.filtersForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    state.selection = { ...state.draft };
    state.displayedDate = new Date(state.selection.year, state.displayedDate.getMonth(), 1);
    saveSelection();
    closeFilters();
    applyTranslations();
    await hydrateSelection(state.selection);
    await loadCalendar();
    rememberCurrentLocation();
    render();
  });

  elements.previousMonth.addEventListener('click', async () => {
    await shiftMonth(-1);
  });

  elements.nextMonth.addEventListener('click', async () => {
    await shiftMonth(1);
  });

  elements.detailOverlay.addEventListener('click', (event) => {
    if (!event.target.closest('.detail-sheet')) {
      closeDetail();
    }
  });

  elements.closeDetail.addEventListener('click', closeDetail);
  elements.installApp.addEventListener('click', handleInstallClick);
  elements.dismissInstall.addEventListener('click', dismissInstallCard);

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    showInstallCard();
  });

  window.addEventListener('appinstalled', () => {
    state.deferredInstallPrompt = null;
    dismissInstallCard();
  });
}

async function shiftMonth(delta) {
  const nextDate = new Date(state.displayedDate.getFullYear(), state.displayedDate.getMonth() + delta, 1);
  const nextYear = nextDate.getFullYear();

  if (!supportedYears.includes(nextYear)) {
    showToast(t(state.selection.language, 'unavailableYear'));
    return;
  }

  const yearChanged = nextYear !== state.selection.year;
  state.displayedDate = nextDate;

  if (yearChanged) {
    state.selection.year = nextYear;
    saveSelection();
    await hydrateSelection(state.selection);
    await loadCalendar();
  }

  render();
}

async function goToCurrentMonth() {
  const yearChanged = state.selection.year !== currentYear;
  state.displayedDate = new Date(currentYear, now.getMonth(), 1);

  if (yearChanged) {
    state.selection.year = currentYear;
    saveSelection();
    await hydrateSelection(state.selection);
    await loadCalendar();
  }

  render();
}

async function openFilters() {
  state.draft = { ...state.selection };
  await refreshDraftCommunities();
  elements.municipalitySearch.value = '';
  renderRecentLocations();
  syncDraftSelectValues();
  elements.filterOverlay.hidden = false;
}

function closeFilters() {
  elements.filterOverlay.hidden = true;
  state.draft = null;
}

async function hydrateSelection(selection) {
  state.communities = await provider.listCommunities(selection.year);
  const community = state.communities.find((item) => item.slug === selection.communitySlug) ?? state.communities[0];
  selection.communitySlug = community.slug;

  state.provinces = await provider.listProvinces(selection.year, selection.communitySlug);
  const province = state.provinces.find((item) => item.slug === selection.provinceSlug) ?? state.provinces[0];
  selection.provinceSlug = province.slug;

  state.municipalities = await provider.listMunicipalities(selection.year, selection.communitySlug, selection.provinceSlug);
  const municipality = state.municipalities.find((item) => item.slug === selection.municipalitySlug) ?? state.municipalities[0];
  selection.municipalitySlug = municipality.slug;
}

async function refreshDraftCommunities() {
  try {
    state.communities = await provider.listCommunities(state.draft.year);
    const community = state.communities.find((item) => item.slug === state.draft.communitySlug) ?? state.communities[0];
    state.draft.communitySlug = community.slug;
    renderOptions(elements.communitySelect, state.communities, 'slug', 'name');
    await refreshDraftProvinces();
  } catch {
    showToast(t(state.selection.language, 'unavailableYear'));
  }
}

async function refreshDraftProvinces() {
  state.provinces = await provider.listProvinces(state.draft.year, state.draft.communitySlug);
  const province = state.provinces.find((item) => item.slug === state.draft.provinceSlug) ?? state.provinces[0];
  state.draft.provinceSlug = province.slug;
  renderOptions(elements.provinceSelect, state.provinces, 'slug', 'name');
  await refreshDraftMunicipalities();
}

async function refreshDraftMunicipalities() {
  state.municipalities = await provider.listMunicipalities(
    state.draft.year,
    state.draft.communitySlug,
    state.draft.provinceSlug,
  );
  const municipality = state.municipalities.find((item) => item.slug === state.draft.municipalitySlug) ?? state.municipalities[0];
  state.draft.municipalitySlug = municipality.slug;
  elements.municipalitySearch.value = '';
  filterMunicipalities('');
  syncDraftSelectValues();
}

function syncDraftSelectValues() {
  elements.yearSelect.value = String(state.draft.year);
  elements.communitySelect.value = state.draft.communitySlug;
  elements.provinceSelect.value = state.draft.provinceSlug;
  elements.municipalitySelect.value = state.draft.municipalitySlug;
  elements.languageSelect.value = state.draft.language;
}

function renderOptions(select, items, valueKey, labelKey) {
  select.innerHTML = items
    .map((item) => `<option value="${item[valueKey]}">${item[labelKey]}</option>`)
    .join('');
}

async function loadCalendar() {
  showToast(t(state.selection.language, 'loading'));
  elements.calendarCard.classList.add('is-loading');

  try {
    state.calendar = await provider.getCalendar(
      state.selection.year,
      state.selection.communitySlug,
      state.selection.provinceSlug,
      state.selection.municipalitySlug,
    );
    state.holidaysByDate = indexHolidaysByDate(state.calendar.holidays);
    hideToast();
  } catch {
    state.calendar = null;
    state.holidaysByDate = new Map();
    showToast(t(state.selection.language, 'loadError'));
  } finally {
    elements.calendarCard.classList.remove('is-loading');
  }
}

function render() {
  document.documentElement.lang = state.selection.language;
  renderHeader();
  renderWeekdays();
  renderCalendar();
}

function renderHeader() {
  const language = getLanguage(state.selection.language);
  const monthName = new Intl.DateTimeFormat(language.locale, { month: 'long' }).format(state.displayedDate);
  elements.monthTitle.textContent = `${capitalize(monthName)} ${state.displayedDate.getFullYear()}`;

  const community = state.calendar?.region?.name ?? findBySlug(state.communities, state.selection.communitySlug)?.name ?? '—';
  const province = state.calendar?.province?.name ?? findBySlug(state.provinces, state.selection.provinceSlug)?.name ?? '—';
  const municipality = state.calendar?.municipality?.name ?? findBySlug(state.municipalities, state.selection.municipalitySlug)?.name ?? '—';
  elements.regionTitle.innerHTML = `${escapeHtml(community)} · ${escapeHtml(province)} · <strong>${escapeHtml(municipality)}</strong>`;
}

function renderWeekdays() {
  const language = getLanguage(state.selection.language);
  const monday = new Date(2024, 0, 1);
  elements.weekdays.innerHTML = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const label = new Intl.DateTimeFormat(language.locale, { weekday: 'short' }).format(date);
    return `<div class="weekday">${label}</div>`;
  }).join('');
}

function renderCalendar() {
  const cells = buildMonthGrid(state.displayedDate.getFullYear(), state.displayedDate.getMonth());
  const today = isoDate(now);

  elements.calendarGrid.innerHTML = cells
    .map((cell) => {
      const holidays = state.holidaysByDate.get(cell.iso) ?? [];
      const kinds = uniqueHolidayKinds(holidays);
      const classes = [
        'day-cell',
        cell.currentMonth ? 'is-current-month' : 'is-muted',
        cell.weekend ? 'is-weekend' : '',
        cell.iso === today ? 'is-today' : '',
        holidays.length ? 'has-holiday' : '',
      ].filter(Boolean).join(' ');

      const dots = kinds
        .map((kind) => `<span class="holiday-dot ${kind}" aria-hidden="true"></span>`)
        .join('');

      return `
        <button
          class="${classes}"
          type="button"
          data-date="${cell.iso}"
          ${cell.currentMonth ? '' : 'tabindex="-1"'}
        >
          <span class="day-number">${cell.date.getDate()}</span>
          ${dots ? `<span class="holiday-dots">${dots}</span>` : ''}
        </button>
      `;
    })
    .join('');

  elements.calendarGrid.querySelectorAll('.is-current-month').forEach((button) => {
    button.addEventListener('click', () => openDetail(button.dataset.date));
  });

  elements.calendarCard.classList.remove('month-refresh');
  requestAnimationFrame(() => {
    elements.calendarCard.classList.add('month-refresh');
  });
}

function openDetail(dateIso) {
  const holidays = state.holidaysByDate.get(dateIso) ?? [];
  if (!holidays.length) {
    return;
  }

  const language = getLanguage(state.selection.language);
  const date = new Date(`${dateIso}T12:00:00`);
  elements.detailDate.textContent = new Intl.DateTimeFormat(language.locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  elements.detailTitle.textContent = holidays.length === 1 ? holidays[0].name : `${holidays.length} ${t(state.selection.language, 'holidays')}`;
  elements.detailContent.innerHTML = holidays
    .map((holiday) => {
      const sourceLink = holiday.sourceUrl
        ? `<a class="source-link" href="${holiday.sourceUrl}" target="_blank" rel="noreferrer">${t(state.selection.language, 'openSource')}</a>`
        : '';

      return `
        <article class="holiday-detail">
          <div class="holiday-detail-header">
            <span class="dot ${holiday.kind}" aria-hidden="true"></span>
            <h3>${labelForKind(holiday.kind)}</h3>
          </div>
          <p><strong>${t(state.selection.language, 'officialName')}:</strong> ${holiday.name}</p>
          ${holiday.source ? `<p><strong>${t(state.selection.language, 'source')}:</strong> ${holiday.source}</p>` : ''}
          ${sourceLink}
        </article>
      `;
    })
    .join('');

  elements.detailOverlay.hidden = false;
}

function closeDetail() {
  elements.detailOverlay.hidden = true;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(state.selection.language, node.dataset.i18n);
  });
  elements.openFilters.setAttribute('aria-label', t(state.selection.language, 'openFilters'));
  elements.goToday.setAttribute('aria-label', t(state.selection.language, 'goToday'));
  elements.closeFilters.setAttribute('aria-label', t(state.selection.language, 'closeFilters'));
  elements.previousMonth.setAttribute('aria-label', t(state.selection.language, 'previousMonth'));
  elements.nextMonth.setAttribute('aria-label', t(state.selection.language, 'nextMonth'));
  elements.closeDetail.setAttribute('aria-label', t(state.selection.language, 'closeDetail'));
  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.setAttribute('placeholder', t(state.selection.language, node.dataset.i18nPlaceholder));
  });
  if (isIosInstallHintEligible()) {
    elements.installCopy.textContent = t(state.selection.language, 'installIosCopy');
  }
}

function labelForKind(kind) {
  return t(state.selection.language, kind);
}

function findBySlug(items, slug) {
  return items.find((item) => item.slug === slug);
}

function capitalize(value) {
  return value.charAt(0).toLocaleUpperCase() + value.slice(1);
}

function filterMunicipalities(query) {
  const normalizedQuery = normalizeText(query);
  const filteredMunicipalities = state.municipalities.filter((municipality) =>
    normalizeText(municipality.name).includes(normalizedQuery),
  );

  if (!filteredMunicipalities.length) {
    elements.municipalitySelect.innerHTML = `<option value="">${t(state.draft.language, 'noCityMatches')}</option>`;
    elements.municipalitySelect.value = '';
    elements.municipalityCount.textContent = `0 ${t(state.draft.language, 'municipalitiesShown')}`;
    elements.applyFilters.disabled = true;
    return;
  }

  const visibleMunicipalities = filteredMunicipalities;
  const currentVisible = visibleMunicipalities.some((municipality) => municipality.slug === state.draft.municipalitySlug);
  if (!currentVisible && visibleMunicipalities.length) {
    state.draft.municipalitySlug = visibleMunicipalities[0].slug;
  }

  renderOptions(elements.municipalitySelect, visibleMunicipalities, 'slug', 'name');
  elements.municipalitySelect.value = state.draft.municipalitySlug;
  elements.municipalityCount.textContent = `${visibleMunicipalities.length} ${t(state.draft.language, 'municipalitiesShown')}`;
  elements.applyFilters.disabled = false;
}

function rememberCurrentLocation() {
  const location = {
    communitySlug: state.selection.communitySlug,
    provinceSlug: state.selection.provinceSlug,
    municipalitySlug: state.selection.municipalitySlug,
    communityName: state.calendar?.region?.name ?? findBySlug(state.communities, state.selection.communitySlug)?.name,
    provinceName: state.calendar?.province?.name ?? findBySlug(state.provinces, state.selection.provinceSlug)?.name,
    municipalityName: state.calendar?.municipality?.name ?? findBySlug(state.municipalities, state.selection.municipalitySlug)?.name,
  };

  if (!location.communityName || !location.provinceName || !location.municipalityName) {
    return;
  }

  const key = `${location.communitySlug}:${location.provinceSlug}:${location.municipalitySlug}`;
  state.recentLocations = [
    location,
    ...state.recentLocations.filter(
      (item) => `${item.communitySlug}:${item.provinceSlug}:${item.municipalitySlug}` !== key,
    ),
  ].slice(0, 5);
  saveRecentLocations();
}

function renderRecentLocations() {
  if (!state.recentLocations.length) {
    elements.quickLocations.hidden = true;
    elements.recentLocationsList.innerHTML = '';
    return;
  }

  elements.quickLocations.hidden = false;
  elements.recentLocationsList.innerHTML = state.recentLocations
    .map(
      (location) => `
        <button
          class="location-chip"
          type="button"
          data-community="${location.communitySlug}"
          data-province="${location.provinceSlug}"
          data-municipality="${location.municipalitySlug}"
        >
          ${escapeHtml(location.municipalityName)}
        </button>
      `,
    )
    .join('');

  elements.recentLocationsList.querySelectorAll('.location-chip').forEach((button) => {
    button.addEventListener('click', async () => {
      state.draft.communitySlug = button.dataset.community;
      state.draft.provinceSlug = button.dataset.province;
      state.draft.municipalitySlug = button.dataset.municipality;
      await refreshDraftProvinces();
      syncDraftSelectValues();
    });
  });
}

function normalizeText(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

let toastTimeout;
function showToast(message) {
  clearTimeout(toastTimeout);
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  toastTimeout = setTimeout(hideToast, 2200);
}

function hideToast() {
  clearTimeout(toastTimeout);
  elements.toast.hidden = true;
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // The app remains usable without offline support.
    });
  }
}

function showInstallCard() {
  if (isStandaloneMode() || sessionStorage.getItem('festivos-install-dismissed') === '1') {
    return;
  }

  elements.installCopy.textContent = isIosInstallHintEligible()
    ? t(state.selection.language, 'installIosCopy')
    : t(state.selection.language, 'installCopy');
  elements.installApp.hidden = isIosInstallHintEligible();
  elements.installCard.hidden = false;
}

async function handleInstallClick() {
  if (!state.deferredInstallPrompt) {
    return;
  }

  state.deferredInstallPrompt.prompt();
  await state.deferredInstallPrompt.userChoice;
  state.deferredInstallPrompt = null;
  dismissInstallCard();
}

function dismissInstallCard() {
  elements.installCard.hidden = true;
  sessionStorage.setItem('festivos-install-dismissed', '1');
}

function isStandaloneMode() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIosInstallHintEligible() {
  const userAgent = window.navigator.userAgent.toLocaleLowerCase();
  return /iphone|ipad|ipod/.test(userAgent) && !isStandaloneMode();
}

if (isIosInstallHintEligible()) {
  window.setTimeout(showInstallCard, 1200);
}
