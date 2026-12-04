'use strict';

const BOOKS_KEY = 'readingList';
const FILTER_KEY = 'readingListFilter';
const DRAFT_KEY = 'readingListDraft';
const VALID_FILTERS = ['all', 'unread', 'read'];

let books = [];
let currentFilter = 'all';

const form = document.querySelector('#book-form');
const titleInput = document.querySelector('#book-title');
const list = document.querySelector('#book-list');
const emptyState = document.querySelector('#empty-state');
const emptyMessage = document.querySelector('#empty-message');
const count = document.querySelector('#book-count');
const formMessage = document.querySelector('#form-message');
const warning = document.querySelector('#storage-warning');
const filterButtons = [...document.querySelectorAll('.filter')];

function showWarning(message) {
  warning.textContent = message;
  warning.hidden = false;
}

function readBooks() {
  let stored;
  try {
    stored = localStorage.getItem(BOOKS_KEY);
    if (stored === null) return [];
    const parsed = JSON.parse(stored);
    const valid = Array.isArray(parsed) && parsed.every(book =>
      book !== null &&
      typeof book === 'object' &&
      !Array.isArray(book) &&
      (typeof book.id === 'string' || typeof book.id === 'number') &&
      typeof book.title === 'string' &&
      book.title.trim().length > 0 &&
      typeof book.read === 'boolean'
    );
    if (!valid) throw new Error('Некорректная структура списка');
    return parsed;
  } catch (error) {
    showWarning('Не удалось прочитать сохранённый список: данные повреждены или недоступны. Открыт пустой список. После добавления записи данные будут сохранены заново.');
    return [];
  }
}

function readFilter() {
  try {
    const savedFilter = localStorage.getItem(FILTER_KEY);
    return VALID_FILTERS.includes(savedFilter) ? savedFilter : 'all';
  } catch (error) {
    showWarning('Не удалось прочитать сохранённый фильтр. Установлен режим «Все».');
    return 'all';
  }
}

function saveBooks() {
  try {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
  } catch (error) {
    showWarning('Не удалось сохранить список в localStorage. Работа продолжается с данными в памяти браузера.');
  }
}

function saveFilter() {
  try {
    localStorage.setItem(FILTER_KEY, currentFilter);
  } catch (error) {
    showWarning('Не удалось сохранить фильтр. Текущий режим действует до закрытия страницы.');
  }
}

function saveDraft() {
  try {
    if (titleInput.value.length > 0) {
      sessionStorage.setItem(DRAFT_KEY, titleInput.value);
    } else {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  } catch (error) {
    showWarning('Не удалось сохранить черновик в sessionStorage.');
  }
}

function restoreDraft() {
  try {
    titleInput.value = sessionStorage.getItem(DRAFT_KEY) || '';
  } catch (error) {
    showWarning('Не удалось восстановить черновик из sessionStorage.');
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    showWarning('Не удалось удалить сохранённый черновик.');
  }
}

function visibleBooks() {
  if (currentFilter === 'read') return books.filter(book => book.read);
  if (currentFilter === 'unread') return books.filter(book => !book.read);
  return books;
}

function render() {
  list.replaceChildren();
  const shown = visibleBooks();
  count.textContent = String(books.length);

  filterButtons.forEach(button => {
    const active = button.dataset.filter === currentFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  shown.forEach(book => {
    const item = document.createElement('li');
    item.className = `book-item${book.read ? ' is-read' : ''}`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'status-toggle';
    toggle.setAttribute('aria-label', book.read ? 'Отметить как непрочитанное' : 'Отметить как прочитанное');
    toggle.setAttribute('aria-pressed', String(book.read));
    toggle.textContent = book.read ? '✓' : '';
    toggle.addEventListener('click', () => toggleBook(book.id));

    const title = document.createElement('span');
    title.className = 'book-title';
    title.textContent = book.title;

    const status = document.createElement('span');
    status.className = 'status-label';
    status.textContent = book.read ? 'Прочитано' : 'К прочтению';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-button';
    remove.setAttribute('aria-label', `Удалить запись: ${book.title}`);
    remove.title = 'Удалить';
    remove.textContent = '×';
    remove.addEventListener('click', () => deleteBook(book.id));

    item.append(toggle, title, status, remove);
    list.append(item);
  });

  emptyState.hidden = shown.length > 0;
  if (shown.length === 0) {
    emptyMessage.textContent = books.length === 0
      ? 'Список пока пуст'
      : currentFilter === 'read'
        ? 'Нет прочитанных книг'
        : currentFilter === 'unread'
          ? 'Нет книг к прочтению'
          : 'Список пока пуст';
  }
}

function addBook(title) {
  books.unshift({
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    read: false
  });
  saveBooks();
  render();
}

function toggleBook(id) {
  books = books.map(book => book.id === id ? { ...book, read: !book.read } : book);
  saveBooks();
  render();
}

function deleteBook(id) {
  books = books.filter(book => book.id !== id);
  saveBooks();
  render();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    formMessage.textContent = 'Введите название книги.';
    titleInput.focus();
    return;
  }
  formMessage.textContent = '';
  addBook(title);
  titleInput.value = '';
  clearDraft();
  titleInput.focus();
});

titleInput.addEventListener('input', () => {
  formMessage.textContent = '';
  saveDraft();
});

filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    saveFilter();
    render();
  });
});

// Восстановление сохранённого состояния при запуске приложения.
books = readBooks();
currentFilter = readFilter();
restoreDraft();
render();
