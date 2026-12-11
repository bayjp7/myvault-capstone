const USER_AGENT_HEADER = {
    Accept: 'application/json',
    'User-Agent': 'MyVaultCapstoneApp/1.0'
};

const CAFE_IMAGES = [
    '/images/cafes/cafe-1.jpg',
    '/images/cafes/cafe-3.jpg',
    '/images/cafes/cafe-4.jpg',
    '/images/cafes/cafe-5.jpg',
    '/images/cafes/cafe-2.jpg'
];

const fetchJsonWithTimeout = async (url, timeoutMs = 4500) => {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: USER_AGENT_HEADER
    });
    if (!response.ok) {
        throw new Error(`Lookup failed with status ${response.status}`);
    }
    return response.json();
};

const fetchImdbSuggestions = async (query) => {
    const url = `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query)}.json`;
    const json = await fetchJsonWithTimeout(url);
    return Array.isArray(json.d) ? json.d : [];
};

const lookupMovies = async (query) => {
    const items = await fetchImdbSuggestions(query);

    return items
        .filter((item) => item.l && item.i?.imageUrl && item.q && item.q !== 'video game')
        .slice(0, 5)
        .map((item) => ({
            title: item.l,
            subtitle: [item.q, item.y].filter(Boolean).join(' · '),
            imageUrl: item.i.imageUrl,
            suggestedHighlight: ''
        }));
};

const lookupGames = async (query) => {
    const steamUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=US`;

    const [steamRes, imdbRes] = await Promise.allSettled([
        fetchJsonWithTimeout(steamUrl),
        fetchImdbSuggestions(query)
    ]);

    const results = [];
    const seenTitles = new Set();

    if (steamRes.status === 'fulfilled') {
        const steamItems = Array.isArray(steamRes.value?.items) ? steamRes.value.items : [];
        steamItems.forEach((item) => {
            if (!item.name || !item.tiny_image) return;
            const key = item.name.toLowerCase().trim();
            if (seenTitles.has(key)) return;
            seenTitles.add(key);
            results.push({
                title: item.name,
                subtitle: 'PC (Steam)',
                imageUrl: item.tiny_image,
                suggestedHighlight: 'PC (Steam)'
            });
        });
    }

    if (imdbRes.status === 'fulfilled') {
        imdbRes.value
            .filter((item) => item.l && item.i?.imageUrl && item.q === 'video game')
            .forEach((item) => {
                const key = item.l.toLowerCase().trim();
                if (seenTitles.has(key)) return;
                seenTitles.add(key);
                results.push({
                    title: item.l,
                    subtitle: item.y ? `Video Game · ${item.y}` : 'Video Game',
                    imageUrl: item.i.imageUrl,
                    suggestedHighlight: ''
                });
            });
    }

    return results.slice(0, 6);
};

const formatOsmLocation = (address = {}) => {
    const area = address.suburb || address.village || address.neighbourhood || address.road || '';
    const city = address.city || address.town || address.county || address.state || '';
    return [area, city].filter(Boolean).join(', ');
};

const pickCafeImage = (seedText, offset = 0) => {
    let hash = 0;
    for (let i = 0; i < seedText.length; i += 1) {
        hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
    }
    return CAFE_IMAGES[(hash + offset) % CAFE_IMAGES.length];
};

const lookupCafes = async (query) => {
    const osmUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=jsonv2&addressdetails=1&limit=5&countrycodes=id`;
    const results = [];
    const seen = new Set();

    try {
        const places = await fetchJsonWithTimeout(osmUrl);
        if (Array.isArray(places)) {
            places
                .filter((place) => place.name)
                .forEach((place, idx) => {
                    const location = formatOsmLocation(place.address);
                    const key = `${place.name.toLowerCase()}|${location.toLowerCase()}`;
                    if (seen.has(key)) return;
                    seen.add(key);

                    results.push({
                        title: place.name,
                        subtitle: location ? `Cafe · ${location}` : 'Cafe',
                        imageUrl: pickCafeImage(`${place.name}|${location}`, idx),
                        suggestedHighlight: location
                    });
                });
        }
    } catch (error) {
        console.warn('Nominatim cafe lookup warning:', error.message);
    }

    if (results.length === 0) {
        results.push({
            title: query.trim(),
            subtitle: 'Cafe',
            imageUrl: pickCafeImage(query.trim()),
            suggestedHighlight: ''
        });
    }

    return results.slice(0, 5);
};

/**
 * Mencari daftar saran Movie, Game, atau Cafe beserta gambar yang valid tanpa API key.
 */
export const searchMediaByCategory = async (category, query) => {
    const cleanQuery = typeof query === 'string' ? query.trim() : '';
    if (cleanQuery.length < 2) return [];

    try {
        if (category === 'Movie') {
            return await lookupMovies(cleanQuery);
        }
        if (category === 'Game') {
            return await lookupGames(cleanQuery);
        }
        if (category === 'Cafe') {
            return await lookupCafes(cleanQuery);
        }
        return [];
    } catch (error) {
        console.warn('Media lookup warning:', error.message);
        return [];
    }
};

/**
 * Mengambil 1 URL gambar terbaik secara otomatis saat user langsung menyimpan judul.
 */
export const findBestCoverImage = async (category, title) => {
    const matches = await searchMediaByCategory(category, title);
    const firstWithImage = matches.find((item) => item.imageUrl);
    return firstWithImage ? firstWithImage.imageUrl : '';
};

/**
 * GET /api/lookup?category=Movie|Game|Cafe&q=...
 */
export const lookupMedia = async (req, res) => {
    const { category, q } = req.query;
    const data = await searchMediaByCategory(category, q);
    return res.status(200).json({ data });
};
