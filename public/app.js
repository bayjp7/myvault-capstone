const API_URL = '/api/entries';
const LOOKUP_URL = '/api/lookup';

const VIEW_CONFIG = {
    Overview: { breadcrumb: 'Personal Vault', title: 'Overview', category: 'ALL', showStats: true },
    ALL: { breadcrumb: 'Personal Vault', title: 'All Entries', category: 'ALL', showStats: false },
    Movie: { breadcrumb: 'Personal Vault / Categories', title: 'Movies', category: 'Movie', showStats: false },
    Game: { breadcrumb: 'Personal Vault / Categories', title: 'Games', category: 'Game', showStats: false },
    Cafe: { breadcrumb: 'Personal Vault / Categories', title: 'Cafes', category: 'Cafe', showStats: false }
};

const CATEGORY_CONFIG = {
    Movie: {
        highlightLabel: 'Platform Streaming / Bioskop',
        highlightPlaceholder: 'e.g. Netflix / Bioskop',
        tagsLabel: 'Genre / Tags (comma-separated)',
        tagsPlaceholder: 'e.g. Sci-Fi, Thriller',
        titlePlaceholder: 'e.g. Dune: Part Two',
        lookupHint: 'Ketik judul Movie/Series untuk mengambil poster aslinya secara otomatis.'
    },
    Game: {
        highlightLabel: 'Platform Game',
        highlightPlaceholder: 'e.g. PC (Steam) / PS5',
        tagsLabel: 'Genre / Tags (comma-separated)',
        tagsPlaceholder: 'e.g. RPG, Indie, Co-op',
        titlePlaceholder: 'e.g. Hollow Knight',
        lookupHint: 'Ketik nama Game untuk mengambil cover aslinya secara otomatis.'
    },
    Cafe: {
        highlightLabel: 'Location / Area',
        highlightPlaceholder: 'e.g. Margonda, Depok',
        tagsLabel: 'Facilities / Price (comma-separated)',
        tagsPlaceholder: 'e.g. WiFi Kencang, Colokan',
        titlePlaceholder: 'e.g. Kopi Tuku',
        lookupHint: 'Ketik nama Cafe untuk mencari lokasi dan foto cafe secara otomatis.'
    }
};

const state = {
    view: 'ALL',
    status: 'ALL',
    search: '',
    sortBy: 'date',
    sortDir: 'desc',
    entries: [],
    activeDetailItem: null,
    deleteTargetId: null,
    userClearedImage: false
};

// DOM Elements
const navButtons = document.querySelectorAll('.nav-item');
const pillButtons = document.querySelectorAll('.pill-btn');
const kpiButtons = document.querySelectorAll('.kpi-interactive');
const sortButtons = document.querySelectorAll('.sort-btn');
const searchInput = document.getElementById('search-input');

const pageBreadcrumb = document.getElementById('page-breadcrumb');
const pageTitle = document.getElementById('page-title');
const overviewStats = document.getElementById('overview-stats');
const tableCount = document.getElementById('table-count');

const statTotal = document.getElementById('stat-total');
const statWishlist = document.getElementById('stat-wishlist');
const statDone = document.getElementById('stat-done');
const statRating = document.getElementById('stat-rating');

const entriesTbody = document.getElementById('entries-tbody');
const emptyState = document.getElementById('empty-state');
const emptyMessage = document.getElementById('empty-message');

// Detail Modal
const detailModal = document.getElementById('detail-modal');
const detailCoverWrap = document.getElementById('detail-cover-wrap');
const detailCover = document.getElementById('detail-cover');
const detailCategoryBadge = document.getElementById('detail-category-badge');
const detailTitle = document.getElementById('detail-title');
const detailHighlight = document.getElementById('detail-highlight');
const detailStatusWrap = document.getElementById('detail-status-wrap');
const detailRating = document.getElementById('detail-rating');
const detailReview = document.getElementById('detail-review');
const detailTags = document.getElementById('detail-tags');

// Form Modal
const entryModal = document.getElementById('entry-modal');
const modalTitle = document.getElementById('modal-title');
const entryForm = document.getElementById('entry-form');
const entryIdInput = document.getElementById('entry-id');
const entryCategoryInput = document.getElementById('entry-category');
const entryStatusInput = document.getElementById('entry-status');
const entryTitleInput = document.getElementById('entry-title');
const entryHighlightInput = document.getElementById('entry-highlight');
const entryTagsInput = document.getElementById('entry-tags');
const entryImageUrlInput = document.getElementById('entry-image-url');
const coverPreviewBanner = document.getElementById('cover-preview-banner');
const entryImagePreview = document.getElementById('entry-image-preview');
const titleSuggestions = document.getElementById('title-suggestions');
const lookupHint = document.getElementById('lookup-hint');
const entryRatingInput = document.getElementById('entry-rating');
const entryReviewInput = document.getElementById('entry-review');
const labelHighlight = document.getElementById('label-highlight');
const labelTags = document.getElementById('label-tags');
const formError = document.getElementById('form-error');
const starButtons = document.querySelectorAll('.star-btn');

// Delete Modal, Lightbox & Toast
const deleteModal = document.getElementById('delete-modal');
const deleteDesc = document.getElementById('delete-desc');
const imageLightbox = document.getElementById('image-lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const toastEl = document.getElementById('toast');

let toastTimer = null;
let searchDebounce = null;
let lookupDebounce = null;
let activeLookupController = null;

const showToast = (message) => {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 2800);
};

const formatShortDate = (isoString) => {
    if (!isoString) return '—';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const getInitial = (text) => {
    const clean = (text || '').trim();
    return clean ? clean[0].toUpperCase() : '?';
};

const openLightbox = (url, caption) => {
    if (!url) return;
    lightboxImg.src = url;
    lightboxCaption.textContent = caption || '';
    imageLightbox.classList.remove('hidden');
};

const closeLightbox = () => {
    imageLightbox.classList.add('hidden');
    lightboxImg.src = '';
};

const createAvatarOrThumb = (item) => {
    const createFallbackAvatar = () => {
        const avatar = document.createElement('div');
        avatar.className = 'avatar-circle';
        avatar.textContent = getInitial(item.title);
        return avatar;
    };

    if (!item.imageUrl) {
        return createFallbackAvatar();
    }

    const frame = document.createElement('div');
    frame.className = 'entry-thumb-frame';
    frame.title = 'Klik untuk perbesar gambar';
    frame.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(item.imageUrl, item.title);
    });

    const img = document.createElement('img');
    img.className = 'entry-thumb';
    img.src = item.imageUrl;
    img.alt = item.title;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
        frame.replaceWith(createFallbackAvatar());
    });

    frame.appendChild(img);
    return frame;
};

const createStatusPill = (status, interactive = false) => {
    const pill = document.createElement(interactive ? 'button' : 'span');
    if (interactive) pill.type = 'button';
    const isDone = status === 'done';
    pill.className = `status-pill ${isDone ? 'status-done' : 'status-wishlist'}${interactive ? ' status-toggle' : ''}`;
    if (interactive) {
        pill.title = isDone ? 'Klik untuk ubah ke Wishlist' : 'Klik untuk tandai Done';
    }

    const dot = document.createElement('span');
    dot.className = 'status-dot';

    const label = document.createTextNode(isDone ? 'Done' : 'Wishlist');
    pill.append(dot, label);
    return pill;
};

const updateDynamicLabels = (category) => {
    const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.Movie;
    labelHighlight.textContent = cfg.highlightLabel;
    entryHighlightInput.placeholder = cfg.highlightPlaceholder;
    labelTags.textContent = cfg.tagsLabel;
    entryTagsInput.placeholder = cfg.tagsPlaceholder;
    entryTitleInput.placeholder = cfg.titlePlaceholder;
    lookupHint.textContent = cfg.lookupHint;
};

const setImagePreview = (url) => {
    const clean = (url || '').trim();
    if (!clean || !/^(https?:\/\/|\/images\/)/i.test(clean)) {
        entryImagePreview.src = '';
        coverPreviewBanner.classList.add('hidden');
        return;
    }

    entryImagePreview.src = clean;
    coverPreviewBanner.classList.remove('hidden');
};

entryImagePreview.addEventListener('error', () => {
    coverPreviewBanner.classList.add('hidden');
});

const hideSuggestions = () => {
    titleSuggestions.classList.add('hidden');
    titleSuggestions.innerHTML = '';
};

const renderSuggestions = (items) => {
    titleSuggestions.innerHTML = '';
    if (!items || items.length === 0) {
        hideSuggestions();
        return;
    }

    items.forEach((suggestion) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'suggestion-item';

        if (suggestion.imageUrl) {
            const thumb = document.createElement('img');
            thumb.className = 'suggestion-thumb';
            thumb.src = suggestion.imageUrl;
            thumb.alt = suggestion.title;
            btn.appendChild(thumb);
        }

        const info = document.createElement('div');
        info.className = 'suggestion-info';

        const titleSpan = document.createElement('span');
        titleSpan.className = 'suggestion-title';
        titleSpan.textContent = suggestion.title;
        info.appendChild(titleSpan);

        if (suggestion.subtitle) {
            const subSpan = document.createElement('span');
            subSpan.className = 'suggestion-sub';
            subSpan.textContent = suggestion.subtitle;
            info.appendChild(subSpan);
        }

        btn.appendChild(info);
        btn.addEventListener('click', () => {
            entryTitleInput.value = suggestion.title;
            state.userClearedImage = false;
            if (suggestion.imageUrl) {
                entryImageUrlInput.value = suggestion.imageUrl;
                setImagePreview(suggestion.imageUrl);
            }
            if (!entryHighlightInput.value.trim() && suggestion.suggestedHighlight) {
                entryHighlightInput.value = suggestion.suggestedHighlight;
            }
            hideSuggestions();
        });

        titleSuggestions.appendChild(btn);
    });

    titleSuggestions.classList.remove('hidden');
};

const performTitleLookup = async (query) => {
    const category = entryCategoryInput.value;
    if (!['Movie', 'Game', 'Cafe'].includes(category) || query.trim().length < 2) {
        hideSuggestions();
        return;
    }

    if (activeLookupController) {
        activeLookupController.abort();
    }
    activeLookupController = new AbortController();

    titleSuggestions.innerHTML = '<div class="suggestion-status">Mencari gambar &amp; info...</div>';
    titleSuggestions.classList.remove('hidden');

    try {
        const params = new URLSearchParams({ category, q: query.trim() });
        const res = await fetch(`${LOOKUP_URL}?${params.toString()}`, {
            signal: activeLookupController.signal
        });
        const result = await res.json();
        renderSuggestions(result.data || []);
    } catch (error) {
        if (error.name !== 'AbortError') {
            hideSuggestions();
        }
    }
};

const setStarDisplay = (value) => {
    const num = Number(value) || 0;
    entryRatingInput.value = num > 0 ? String(num) : '';
    starButtons.forEach((btn) => {
        const starVal = Number(btn.dataset.value);
        btn.classList.toggle('active', starVal <= num);
    });
};

const renderStats = (stats) => {
    statTotal.textContent = stats.total ?? 0;
    statWishlist.textContent = stats.wishlist ?? 0;
    statDone.textContent = stats.done ?? 0;
    statRating.textContent = `${Number(stats.avgRating || 0).toFixed(1)} ★`;
};

const updateSortIndicators = () => {
    sortButtons.forEach((btn) => {
        const isActive = btn.dataset.sort === state.sortBy;
        btn.classList.toggle('active', isActive);
        const ind = btn.querySelector('.sort-ind');
        if (ind) {
            ind.textContent = isActive ? (state.sortDir === 'asc' ? '↑' : '↓') : '';
        }
    });
};

const getSortedEntries = () => {
    const list = [...state.entries];
    const dir = state.sortDir === 'asc' ? 1 : -1;

    list.sort((a, b) => {
        switch (state.sortBy) {
            case 'title':
                return dir * a.title.localeCompare(b.title);
            case 'category':
                return dir * a.category.localeCompare(b.category);
            case 'status':
                return dir * a.status.localeCompare(b.status);
            case 'rating': {
                const ra = typeof a.rating === 'number' ? a.rating : -1;
                const rb = typeof b.rating === 'number' ? b.rating : -1;
                return dir * (ra - rb);
            }
            case 'date':
            default: {
                const da = new Date(a.updatedAt || a.createdAt).getTime() || 0;
                const db = new Date(b.updatedAt || b.createdAt).getTime() || 0;
                return dir * (da - db);
            }
        }
    });

    return list;
};

const updateEntryInline = async (item, overrides, toastMessage) => {
    try {
        const payload = {
            title: item.title,
            category: item.category,
            status: overrides.status ?? item.status,
            rating: overrides.rating !== undefined ? overrides.rating : item.rating,
            review: item.review || '',
            imageUrl: item.imageUrl || '',
            skipAutoImage: !item.imageUrl,
            meta: item.meta || { highlight: '', tags: [] }
        };

        const res = await fetch(`${API_URL}/${item._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!res.ok) {
            throw new Error(result.message || 'Gagal memperbarui data');
        }

        showToast(toastMessage);
        await fetchEntries();
        if (state.activeDetailItem && state.activeDetailItem._id === item._id && result.data) {
            openDetailModal(result.data);
        }
    } catch (error) {
        showToast(error.message);
    }
};

const renderTable = () => {
    entriesTbody.innerHTML = '';
    updateSortIndicators();

    const sortedEntries = getSortedEntries();
    const count = sortedEntries.length;
    tableCount.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;

    if (count === 0) {
        emptyState.classList.remove('hidden');
        emptyMessage.textContent = state.search || state.status !== 'ALL' || VIEW_CONFIG[state.view].category !== 'ALL'
            ? 'Tidak ada data yang cocok dengan filter.'
            : 'Belum ada data di MyVault. Klik "+ New Entry" untuk mulai.';
        return;
    }

    emptyState.classList.add('hidden');

    sortedEntries.forEach((item) => {
        const tr = document.createElement('tr');
        tr.addEventListener('click', () => openDetailModal(item));

        // Col 1: Entry (Uncropped Frame + Title + Review snippet)
        const tdEntry = document.createElement('td');
        const entryCell = document.createElement('div');
        entryCell.className = 'entry-cell';

        const visual = createAvatarOrThumb(item);

        const titleWrap = document.createElement('div');
        const titleSpan = document.createElement('span');
        titleSpan.className = 'entry-title';
        titleSpan.textContent = item.title;
        titleWrap.appendChild(titleSpan);

        if (item.review) {
            const subSpan = document.createElement('span');
            subSpan.className = 'entry-sub';
            subSpan.textContent = item.review;
            titleWrap.appendChild(subSpan);
        }

        entryCell.append(visual, titleWrap);
        tdEntry.appendChild(entryCell);

        // Col 2: Category
        const tdCategory = document.createElement('td');
        const catBadge = document.createElement('span');
        catBadge.className = 'cat-badge';
        catBadge.textContent = item.category;
        tdCategory.appendChild(catBadge);

        // Col 3: Platform / Location
        const tdHighlight = document.createElement('td');
        tdHighlight.className = 'cell-muted';
        tdHighlight.textContent = item.meta?.highlight || '—';

        // Col 4: Date
        const tdDate = document.createElement('td');
        tdDate.className = 'cell-date';
        tdDate.textContent = formatShortDate(item.updatedAt || item.createdAt);

        // Col 5: Rating
        const tdRating = document.createElement('td');
        if (typeof item.rating === 'number' && item.rating >= 1) {
            tdRating.className = 'cell-rating';
            const star = document.createElement('span');
            star.className = 'star';
            star.textContent = '★';
            tdRating.append(star, document.createTextNode(`${item.rating}.0`));
        } else {
            tdRating.className = 'cell-rating cell-rating-empty';
            tdRating.textContent = '—';
        }

        // Col 6: Interactive Status Pill
        const tdStatus = document.createElement('td');
        const statusBtn = createStatusPill(item.status, true);
        statusBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const nextStatus = item.status === 'done' ? 'wishlist' : 'done';
            updateEntryInline(
                item,
                { status: nextStatus },
                nextStatus === 'done' ? `"${item.title}" ditandai Done` : `"${item.title}" dikembalikan ke Wishlist`
            );
        });
        tdStatus.appendChild(statusBtn);

        // Col 7: Actions
        const tdActions = document.createElement('td');
        tdActions.className = 'col-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'row-action-btn';
        editBtn.textContent = item.status === 'wishlist' ? 'Review' : 'Edit';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditModal(item, item.status === 'wishlist');
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'row-action-btn delete';
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openDeleteModal(item);
        });

        tdActions.append(editBtn, deleteBtn);

        tr.append(tdEntry, tdCategory, tdHighlight, tdDate, tdRating, tdStatus, tdActions);
        entriesTbody.appendChild(tr);
    });
};

const fetchEntries = async () => {
    try {
        const viewCfg = VIEW_CONFIG[state.view] || VIEW_CONFIG.ALL;
        const params = new URLSearchParams();
        if (viewCfg.category !== 'ALL') params.set('category', viewCfg.category);
        if (state.status !== 'ALL') params.set('status', state.status);
        if (state.search.trim()) params.set('search', state.search.trim());

        const query = params.toString();
        const res = await fetch(query ? `${API_URL}?${query}` : API_URL);
        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.message || 'Gagal memuat data');
        }

        state.entries = result.data || [];
        renderStats(result.stats || {});
        renderTable();
    } catch (error) {
        showToast(error.message || 'Gagal terhubung ke server');
    }
};

const setActiveStatusPill = (statusVal) => {
    state.status = statusVal;
    pillButtons.forEach((b) => b.classList.toggle('active', b.dataset.status === statusVal));
};

const switchView = (viewKey) => {
    state.view = viewKey;
    const cfg = VIEW_CONFIG[viewKey] || VIEW_CONFIG.ALL;

    navButtons.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.view === viewKey);
    });

    pageBreadcrumb.textContent = cfg.breadcrumb;
    pageTitle.textContent = cfg.title;
    overviewStats.classList.toggle('hidden', !cfg.showStats);

    fetchEntries();
};

// Detail Modal
const openDetailModal = (item) => {
    state.activeDetailItem = item;
    detailCategoryBadge.textContent = item.category;
    detailTitle.textContent = item.title;
    detailHighlight.textContent = item.meta?.highlight || '—';

    if (item.imageUrl) {
        detailCover.src = item.imageUrl;
        detailCoverWrap.classList.remove('hidden');
    } else {
        detailCover.src = '';
        detailCoverWrap.classList.add('hidden');
    }

    detailStatusWrap.innerHTML = '';
    const detailStatusBtn = createStatusPill(item.status, true);
    detailStatusBtn.addEventListener('click', () => {
        const nextStatus = item.status === 'done' ? 'wishlist' : 'done';
        updateEntryInline(
            item,
            { status: nextStatus },
            nextStatus === 'done' ? `"${item.title}" ditandai Done` : `"${item.title}" dikembalikan ke Wishlist`
        );
    });
    detailStatusWrap.appendChild(detailStatusBtn);

    // Interactive inline stars inside Detail Modal
    detailRating.innerHTML = '';
    const currentRating = typeof item.rating === 'number' ? item.rating : 0;
    for (let i = 1; i <= 5; i += 1) {
        const starBtn = document.createElement('button');
        starBtn.type = 'button';
        starBtn.className = `detail-star-btn${i <= currentRating ? ' active' : ''}`;
        starBtn.textContent = '★';
        starBtn.title = `Beri rating ${i}/5`;
        starBtn.addEventListener('click', () => {
            const nextRating = i === currentRating ? null : i;
            updateEntryInline(
                item,
                { rating: nextRating, status: nextRating ? 'done' : item.status },
                nextRating ? `Rating diperbarui ke ${nextRating} ★` : 'Rating direset'
            );
        });
        detailRating.appendChild(starBtn);
    }

    detailReview.textContent = item.review || 'Belum ada catatan atau review.';

    detailTags.innerHTML = '';
    if (Array.isArray(item.meta?.tags) && item.meta.tags.length > 0) {
        item.meta.tags.forEach((tag) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'tag-chip';
            chip.title = `Filter berdasarkan tag "${tag}"`;
            chip.textContent = tag;
            chip.addEventListener('click', () => {
                closeDetailModal();
                searchInput.value = tag;
                state.search = tag;
                fetchEntries();
                showToast(`Filter tag: ${tag}`);
            });
            detailTags.appendChild(chip);
        });
    } else {
        const emptyTag = document.createElement('span');
        emptyTag.className = 'cell-muted';
        emptyTag.textContent = '—';
        detailTags.appendChild(emptyTag);
    }

    detailModal.classList.remove('hidden');
};

detailCover.addEventListener('error', () => {
    detailCoverWrap.classList.add('hidden');
});

detailCoverWrap.addEventListener('click', () => {
    if (state.activeDetailItem?.imageUrl) {
        openLightbox(state.activeDetailItem.imageUrl, state.activeDetailItem.title);
    }
});

const closeDetailModal = () => {
    state.activeDetailItem = null;
    detailModal.classList.add('hidden');
};

// Create / Edit Modal
const openCreateModal = () => {
    entryForm.reset();
    entryIdInput.value = '';
    const viewCat = VIEW_CONFIG[state.view]?.category;
    const defaultCat = viewCat && viewCat !== 'ALL' ? viewCat : 'Movie';

    entryCategoryInput.value = defaultCat;
    entryStatusInput.value = 'wishlist';
    entryImageUrlInput.value = '';
    state.userClearedImage = false;
    setImagePreview('');
    hideSuggestions();
    setStarDisplay(0);
    updateDynamicLabels(defaultCat);
    formError.classList.add('hidden');
    modalTitle.textContent = 'New Entry';
    entryModal.classList.remove('hidden');
    entryTitleInput.focus();
};

const openEditModal = (item, markAsDone) => {
    entryIdInput.value = item._id;
    entryCategoryInput.value = item.category;
    entryStatusInput.value = markAsDone ? 'done' : item.status;
    entryTitleInput.value = item.title;
    entryHighlightInput.value = item.meta?.highlight || '';
    entryTagsInput.value = Array.isArray(item.meta?.tags) ? item.meta.tags.join(', ') : '';
    entryImageUrlInput.value = item.imageUrl || '';
    state.userClearedImage = false;
    setImagePreview(item.imageUrl || '');
    hideSuggestions();
    entryReviewInput.value = item.review || '';
    setStarDisplay(item.rating || 0);
    updateDynamicLabels(item.category);
    formError.classList.add('hidden');
    modalTitle.textContent = markAsDone ? 'Complete & Review Entry' : 'Edit Entry';
    entryModal.classList.remove('hidden');
};

const closeEntryModal = () => {
    hideSuggestions();
    entryModal.classList.add('hidden');
};

// Delete Modal
const openDeleteModal = (item) => {
    state.deleteTargetId = item._id;
    deleteDesc.textContent = `Yakin ingin menghapus "${item.title}" secara permanen?`;
    deleteModal.classList.remove('hidden');
};

const closeDeleteModal = () => {
    state.deleteTargetId = null;
    deleteModal.classList.add('hidden');
};

// Event Listeners
navButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
});

pillButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        setActiveStatusPill(btn.dataset.status);
        fetchEntries();
    });
});

kpiButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const action = btn.dataset.kpiAction;
        if (action === 'rating') {
            state.sortBy = 'rating';
            state.sortDir = 'desc';
            setActiveStatusPill('ALL');
            fetchEntries();
            showToast('Diurutkan dari rating tertinggi');
            return;
        }
        setActiveStatusPill(action);
        fetchEntries();
    });
});

sortButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (state.sortBy === key) {
            state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
            state.sortBy = key;
            state.sortDir = key === 'title' || key === 'category' ? 'asc' : 'desc';
        }
        renderTable();
    });
});

searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
        state.search = e.target.value;
        fetchEntries();
    }, 220);
});

document.getElementById('btn-open-create').addEventListener('click', openCreateModal);
document.getElementById('btn-empty-create').addEventListener('click', openCreateModal);
document.getElementById('btn-close-modal').addEventListener('click', closeEntryModal);
document.getElementById('btn-cancel-modal').addEventListener('click', closeEntryModal);
document.getElementById('btn-close-detail').addEventListener('click', closeDetailModal);
document.getElementById('btn-cancel-delete').addEventListener('click', closeDeleteModal);
document.getElementById('btn-close-lightbox').addEventListener('click', closeLightbox);

document.getElementById('btn-detail-edit').addEventListener('click', () => {
    const item = state.activeDetailItem;
    if (!item) return;
    closeDetailModal();
    openEditModal(item, false);
});

document.getElementById('btn-detail-delete').addEventListener('click', () => {
    const item = state.activeDetailItem;
    if (!item) return;
    closeDetailModal();
    openDeleteModal(item);
});

entryCategoryInput.addEventListener('change', (e) => {
    updateDynamicLabels(e.target.value);
    entryImageUrlInput.value = '';
    state.userClearedImage = false;
    setImagePreview('');
    hideSuggestions();
    if (['Movie', 'Game', 'Cafe'].includes(e.target.value) && entryTitleInput.value.trim().length >= 2) {
        performTitleLookup(entryTitleInput.value);
    }
});

entryTitleInput.addEventListener('input', (e) => {
    clearTimeout(lookupDebounce);
    entryImageUrlInput.value = '';
    state.userClearedImage = false;
    setImagePreview('');
    const val = e.target.value;
    lookupDebounce = setTimeout(() => {
        performTitleLookup(val);
    }, 320);
});

entryTitleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        hideSuggestions();
    }
});

document.getElementById('btn-clear-image').addEventListener('click', () => {
    entryImageUrlInput.value = '';
    state.userClearedImage = true;
    setImagePreview('');
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.autocomplete-wrap')) {
        hideSuggestions();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!imageLightbox.classList.contains('hidden')) {
        closeLightbox();
    } else if (!deleteModal.classList.contains('hidden')) {
        closeDeleteModal();
    } else if (!entryModal.classList.contains('hidden')) {
        closeEntryModal();
    } else if (!detailModal.classList.contains('hidden')) {
        closeDetailModal();
    }
});

starButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        setStarDisplay(btn.dataset.value);
    });
});

document.getElementById('btn-clear-rating').addEventListener('click', () => {
    setStarDisplay(0);
});

entryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.classList.add('hidden');

    const title = entryTitleInput.value.trim();
    if (!title) {
        formError.textContent = 'Judul / Nama wajib diisi.';
        formError.classList.remove('hidden');
        return;
    }

    const id = entryIdInput.value;
    const payload = {
        title,
        category: entryCategoryInput.value,
        status: entryStatusInput.value,
        rating: entryRatingInput.value ? Number(entryRatingInput.value) : null,
        review: entryReviewInput.value.trim(),
        imageUrl: entryImageUrlInput.value.trim(),
        skipAutoImage: state.userClearedImage,
        meta: {
            highlight: entryHighlightInput.value.trim(),
            tags: entryTagsInput.value
        }
    };

    try {
        const res = await fetch(id ? `${API_URL}/${id}` : API_URL, {
            method: id ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.message || 'Gagal menyimpan data');
        }

        closeEntryModal();
        showToast(id ? 'Entry berhasil diperbarui' : 'Entry berhasil ditambahkan');
        await fetchEntries();
    } catch (error) {
        formError.textContent = error.message;
        formError.classList.remove('hidden');
    }
});

document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
    if (!state.deleteTargetId) return;

    try {
        const res = await fetch(`${API_URL}/${state.deleteTargetId}`, {
            method: 'DELETE'
        });
        const result = await res.json();

        if (!res.ok) {
            throw new Error(result.message || 'Gagal menghapus data');
        }

        closeDeleteModal();
        showToast('Entry berhasil dihapus');
        await fetchEntries();
    } catch (error) {
        showToast(error.message);
    }
});

// Close modal on backdrop click
detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) closeDetailModal();
});
entryModal.addEventListener('click', (e) => {
    if (e.target === entryModal) closeEntryModal();
});
deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
});
imageLightbox.addEventListener('click', (e) => {
    if (e.target === imageLightbox) closeLightbox();
});

// Initialize default view
switchView('ALL');
