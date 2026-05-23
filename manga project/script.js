const STORAGE_KEY = 'manga-biblio-v1';
const template = document.getElementById('mangaCardTemplate');
const libraryElement = document.getElementById('library');
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const statusText = document.getElementById('statusText');
const refreshAllBtn = document.getElementById('refreshAllBtn');

let library = loadLibrary();

function loadLibrary() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Fehler beim Laden der Bibliothek', error);
    return [];
  }
}

function saveLibrary() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
}

function normalizeTitle(title) {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findManga(title) {
  return library.find((entry) => normalizeTitle(entry.title) === normalizeTitle(title));
}

function showStatus(message, tone = 'info') {
  statusText.textContent = message;
  statusText.style.color = tone === 'error' ? '#fca5a5' : tone === 'success' ? '#86efac' : '#94a3b8';
}

function buildVolumeList(manga) {
  const wrapper = document.createElement('div');
  wrapper.className = 'volumes-wrapper';

  if (!manga.volumes.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-note';
    empty.textContent = 'Noch keine Bände gefunden. Aktualisiere den Manga erneut, sobald neue Daten verfügbar sind.';
    wrapper.appendChild(empty);
    return wrapper;
  }

  manga.volumes
    .slice()
    .sort((a, b) => Number(a.number) - Number(b.number))
    .forEach((volume) => {
      const label = document.createElement('label');
      label.className = 'volume-pill';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(volume.owned);
      input.addEventListener('change', () => {
        volume.owned = input.checked;
        saveLibrary();
        renderLibrary();
      });

      const text = document.createElement('span');
      text.textContent = `Band ${volume.number}`;

      label.append(input, text);
      wrapper.appendChild(label);
    });

  return wrapper;
}

function renderLibrary() {
  libraryElement.innerHTML = '';

  if (!library.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-note';
    empty.textContent = 'Die Bibliothek ist noch leer. Suche einen Manga, um ihn zu ergänzen.';
    libraryElement.appendChild(empty);
    return;
  }

  library.forEach((manga) => {
    const card = template.content.cloneNode(true);
    const title = card.querySelector('.manga-title');
    const meta = card.querySelector('.manga-meta');
    const volumesWrapper = card.querySelector('.volumes-wrapper');
    const refreshBtn = card.querySelector('.refresh-btn');

    title.textContent = manga.title;

    const ownedCount = manga.volumes.filter((volume) => volume.owned).length;
    const totalCount = manga.volumes.length;
    meta.textContent = `${totalCount} Bände • ${ownedCount} besitzen`;

    const wrapper = buildVolumeList(manga);
    volumesWrapper.replaceWith(wrapper);

    refreshBtn.addEventListener('click', async () => {
      await updateManga(manga.title);
    });

    libraryElement.appendChild(card);
  });
}

function createVolumeEntry(number) {
  return { number: String(number), owned: false };
}

function mergeVolumes(existingVolumes, newVolumes) {
  const map = new Map(existingVolumes.map((volume) => [String(volume.number), volume]));

  newVolumes.forEach((volume) => {
    const key = String(volume.number);
    if (!map.has(key)) {
      map.set(key, createVolumeEntry(key));
    }
  });

  return Array.from(map.values()).sort((a, b) => Number(a.number) - Number(b.number));
}

async function fetchMangadexSearch(query) {
  const response = await fetch(`https://api.mangadex.org/manga?limit=5&title=${encodeURIComponent(query)}&order[relevance]=desc`);
  if (!response.ok) {
    throw new Error(`Suche fehlgeschlagen: ${response.status}`);
  }

  const payload = await response.json();
  const data = payload.data?.[0];
  if (!data) {
    return null;
  }

  const title = data.attributes?.title?.en || data.attributes?.title?.['ja-ro'] || data.attributes?.title?.['ja'] || data.attributes?.title?.[Object.keys(data.attributes?.title || {})[0]] || query;

  const aggregateResponse = await fetch(`https://api.mangadex.org/manga/${data.id}/aggregate?translatedLanguage[]=en`);
  if (!aggregateResponse.ok) {
    return { title, volumes: [] };
  }

  const aggregate = await aggregateResponse.json();
  const volumes = Object.keys(aggregate.volumes || {}).map((key) => ({
    number: key,
    owned: false,
  }));

  return { title, volumes };
}

async function updateManga(query) {
  const title = query.trim();
  if (!title) {
    showStatus('Bitte einen Manga-Namen eingeben.', 'error');
    return;
  }

  let manga = findManga(title);

  try {
    const fetched = await fetchMangadexSearch(title);

    if (fetched) {
      const mergedVolumes = manga
        ? mergeVolumes(manga.volumes, fetched.volumes)
        : fetched.volumes;

      if (!manga) {
        manga = {
          id: crypto.randomUUID(),
          title: fetched.title,
          volumes: mergedVolumes,
        };
        library.push(manga);
        showStatus(`"${fetched.title}" wurde zur Bibliothek hinzugefügt.`, 'success');
      } else {
        manga.title = fetched.title;
        manga.volumes = mergedVolumes;
        showStatus(`"${fetched.title}" wurde aktualisiert.`, 'success');
      }
    } else if (manga) {
      showStatus(`"${manga.title}" wurde aktualisiert, aber es konnten keine neuen Bände gefunden werden.`, 'info');
    } else {
      manga = {
        id: crypto.randomUUID(),
        title,
        volumes: [],
      };
      library.push(manga);
      showStatus(`"${title}" wurde manuell zur Bibliothek hinzugefügt.`, 'success');
    }

    saveLibrary();
    renderLibrary();
    searchInput.value = '';
  } catch (error) {
    console.error(error);
    if (!manga) {
      manga = {
        id: crypto.randomUUID(),
        title,
        volumes: [],
      };
      library.push(manga);
      saveLibrary();
      renderLibrary();
      showStatus(`"${title}" wurde manuell zur Bibliothek hinzugefügt. Die Aktualisierung über die API ist derzeit nicht verfügbar.`, 'info');
    } else {
      showStatus(`"${manga.title}" konnte nicht aktualisiert werden. Die lokale Bibliothek bleibt erhalten.`, 'error');
    }
  }
}

async function refreshAll() {
  if (!library.length) {
    showStatus('Keine Mangas in der Bibliothek vorhanden.', 'info');
    return;
  }

  showStatus('Aktualisiere alle Mangas...', 'info');

  for (const manga of library) {
    try {
      const fetched = await fetchMangadexSearch(manga.title);
      if (fetched) {
        manga.title = fetched.title;
        manga.volumes = mergeVolumes(manga.volumes, fetched.volumes);
      }
    } catch (error) {
      console.error('Fehler beim Aktualisieren von', manga.title, error);
    }
  }

  saveLibrary();
  renderLibrary();
  showStatus('Alle Mangas wurden aktualisiert.', 'success');
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = searchInput.value.trim();
  if (!value) {
    showStatus('Bitte einen Manga-Namen eingeben.', 'error');
    return;
  }
  updateManga(value);
});

refreshAllBtn.addEventListener('click', refreshAll);

renderLibrary();
