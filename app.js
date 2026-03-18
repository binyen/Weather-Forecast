const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const suggestionsList = document.getElementById('suggestions');
const weatherCard = document.getElementById('weatherCard');
const loader = document.getElementById('loader');
const errorMessage = document.getElementById('errorMessage');
const bgLayer = document.getElementById('bgLayer');
const forecastContainer = document.getElementById('forecastContainer');
const favoritesList = document.getElementById('favoritesList');
const favoriteBtn = document.getElementById('favoriteBtn');
const autoLocateBtn = document.getElementById('autoLocateBtn');

// Image Elements
const imageCard = document.getElementById('imageCard');
const locationImage = document.getElementById('locationImage');
const imageLoader = document.getElementById('imageLoader');
const imageError = document.getElementById('imageError');

// State for favorites
let currentCityData = null;

// Weather Elements
const locationName = document.getElementById('locationName');
const locationCountry = document.getElementById('locationCountry');
const tempValue = document.getElementById('tempValue');
const weatherIcon = document.getElementById('weatherIcon');
const windSpeed = document.getElementById('windSpeed');
const humidity = document.getElementById('humidity');
const clockTimeEl = document.getElementById('clockTime');
const clockCityEl = document.getElementById('clockCity');
// New Country Details Elements
const countryFlag = document.getElementById('countryFlag');
const moreDetailsBtn = document.getElementById('moreDetailsBtn');
const countryDetails = document.getElementById('countryDetails');
const countryCapital = document.getElementById('countryCapital');
const countryPopulation = document.getElementById('countryPopulation');
const countryOverview = document.getElementById('countryOverview');

let clockInterval;

// --- Map Initialization ---
const map = L.map('map', { zoomControl: false }).setView([51.5085, -0.1257], 4);
L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 20
}).addTo(map);

let currentMarker = null;

// Add Zoom Control to Bottom Right
L.control.zoom({
    position: 'bottomright'
}).addTo(map);

// Handle clicking anywhere on the map
map.on('click', async (e) => {
    const lat = e.latlng.lat;
    const lon = e.latlng.lng;

    // We reverse-geocode to get the city name of where they clicked
    try {
        loader.classList.remove('hidden');
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2`);
        const data = await res.json();

        let cityName = data.address?.city || data.address?.town || data.address?.village || "Unknown Location";
        let countryName = data.address?.country || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        let countryCode = data.address?.country_code || null;

        if (cityName === "Unknown Location" && data.name) cityName = data.name;

        searchInput.value = `${cityName}, ${countryName}`;
        fetchWeather(lat, lon, cityName, countryName, countryCode);
    } catch (err) {
        console.error("Reverse geocoding failed", err);
        fetchWeather(lat, lon, `${lat.toFixed(2)}`, `${lon.toFixed(2)}`);
    }
});

// --- Auto Locate Logic ---
autoLocateBtn.addEventListener('click', () => {
    if ("geolocation" in navigator) {
        loader.classList.remove('hidden');
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2`);
                const data = await res.json();
                
                let cityName = data.address?.city || data.address?.town || data.address?.village || "Unknown Location";
                let countryName = data.address?.country || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
                let countryCode = data.address?.country_code || null;
                if (cityName === "Unknown Location" && data.name) cityName = data.name;
                
                searchInput.value = `${cityName}, ${countryName}`;
                fetchWeather(lat, lon, cityName, countryName, countryCode);
            } catch (err) {
                console.error("Reverse geocoding failed", err);
                fetchWeather(lat, lon, `${lat.toFixed(2)}`, `${lon.toFixed(2)}`);
            }
        }, (error) => {
            console.error("Geolocation error:", error);
            loader.classList.add('hidden');
            errorMessage.querySelector('p').textContent = "Could not get your location. Please ensure permissions are granted.";
            showError();
        });
    } else {
        errorMessage.querySelector('p').textContent = "Geolocation is not supported by your browser.";
        showError();
    }
});
// ----------------------------

// --- Favorites Logic ---
function getFavorites() {
    return JSON.parse(localStorage.getItem('weatherFavorites')) || [];
}

function saveFavorites(favs) {
    localStorage.setItem('weatherFavorites', JSON.stringify(favs));
}

function renderFavorites() {
    const favs = getFavorites();
    favoritesList.innerHTML = '';

    if (favs.length === 0) {
        favoritesList.classList.add('hidden');
        return;
    }

    favoritesList.classList.remove('hidden');

    favs.forEach(city => {
        const badge = document.createElement('div');
        badge.className = 'favorite-item';
        badge.textContent = city.cityName;
        badge.title = `${city.cityName}, ${city.countryName}`;

        badge.addEventListener('click', () => {
            searchInput.value = `${city.cityName}, ${city.countryName}`;
            fetchWeather(city.lat, city.lon, city.cityName, city.countryName);
        });

        favoritesList.appendChild(badge);
    });
}

function updateFavoriteHeartStatus() {
    if (!currentCityData) return;
    const favs = getFavorites();
    const isFav = favs.some(f => f.lat === currentCityData.lat && f.lon === currentCityData.lon);

    if (isFav) {
        favoriteBtn.classList.add('active');
        favoriteBtn.querySelector('i').classList.remove('far'); // regular
        favoriteBtn.querySelector('i').classList.add('fas');    // solid
    } else {
        favoriteBtn.classList.remove('active');
        favoriteBtn.querySelector('i').classList.remove('fas');
        favoriteBtn.querySelector('i').classList.add('far');
    }
}

favoriteBtn.addEventListener('click', () => {
    if (!currentCityData) return;

    let favs = getFavorites();
    const existingIndex = favs.findIndex(f => f.lat === currentCityData.lat && f.lon === currentCityData.lon);

    if (existingIndex > -1) {
        // Remove it
        favs.splice(existingIndex, 1);
    } else {
        // Add it
        favs.push(currentCityData);
    }

    saveFavorites(favs);
    updateFavoriteHeartStatus();
    renderFavorites();
});
// ----------------------------

let debounceTimer;

// Handle typing in search bar
searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();

    if (query.length < 2) {
        suggestionsList.classList.add('hidden');
        return;
    }

    // Debounce API calls
    debounceTimer = setTimeout(() => {
        fetchSuggestions(query);
    }, 400); // 400ms delay
});

// Handle search button click
searchBtn.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query) {
        suggestionsList.classList.add('hidden');
        fetchSuggestions(query, true);
    }
});

// Handle enter key in search input
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query) {
            suggestionsList.classList.add('hidden');
            fetchSuggestions(query, true);
        }
    }
});

// Hide dropdown when clicking outside
document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !suggestionsList.contains(e.target)) {
        suggestionsList.classList.add('hidden');
    }
});

// --- More Details Toggle ---
moreDetailsBtn.addEventListener('click', () => {
    const isExpanded = countryDetails.classList.contains('hidden');
    
    if (isExpanded) {
        countryDetails.classList.remove('hidden');
        moreDetailsBtn.classList.add('expanded');
        moreDetailsBtn.innerHTML = '<i class="fas fa-chevron-up"></i> Hide Details';
    } else {
        countryDetails.classList.add('hidden');
        moreDetailsBtn.classList.remove('expanded');
        moreDetailsBtn.innerHTML = '<i class="fas fa-chevron-down"></i> More Details';
    }
});

// --- Dynamic Background Animations ---
function updateWeatherAnimations(wmoCode) {
    const container = document.getElementById('weatherAnimationContainer');
    if (!container) return;

    container.innerHTML = ''; // Clear previous animations
    document.getElementById('bgLayer').classList.remove('thunder-flash'); // Clear lightning

    // Rain codes: 51-67 (Drizzle/Rain), 80-82 (Showers)
    if ((wmoCode >= 51 && wmoCode <= 67) || (wmoCode >= 80 && wmoCode <= 82)) {
        for (let i = 0; i < 60; i++) {
            let drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = Math.random() * 100 + 'vw';
            drop.style.animationDuration = (Math.random() * 0.5 + 0.4) + 's'; // Fast fall speed
            drop.style.animationDelay = Math.random() * 2 + 's';
            container.appendChild(drop);
        }
    }
    // Snow codes: 71-77
    else if (wmoCode >= 71 && wmoCode <= 77) {
        for (let i = 0; i < 50; i++) {
            let flake = document.createElement('div');
            flake.className = 'snow-flake';
            flake.style.left = Math.random() * 100 + 'vw';
            flake.style.animationDuration = (Math.random() * 3 + 2) + 's'; // Slow fall speed
            flake.style.animationDelay = Math.random() * 5 + 's';
            flake.style.opacity = Math.random() * 0.8 + 0.2;
            container.appendChild(flake);
        }
    }
    // Thunderstorm codes: 95-99
    else if (wmoCode >= 95) {
        document.getElementById('bgLayer').classList.add('thunder-flash');

        // Add a bit of heavy rain to the thunderstorm
        for (let i = 0; i < 80; i++) {
            let drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = Math.random() * 100 + 'vw';
            drop.style.animationDuration = (Math.random() * 0.4 + 0.3) + 's';
            drop.style.animationDelay = Math.random() * 2 + 's';
            container.appendChild(drop);
        }
    }
}

async function fetchSuggestions(query, autoSelectFirst = false) {
    try {
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
        const data = await response.json();

        suggestionsList.innerHTML = '';

        if (data.results && data.results.length > 0) {
            suggestionsList.classList.remove('hidden');

            data.results.forEach((city, index) => {
                const li = document.createElement('li');
                const displayName = `${city.name}${city.admin1 ? ', ' + city.admin1 : ''}, ${city.country}`;
                li.textContent = displayName;

                li.addEventListener('click', () => {
                    searchInput.value = displayName;
                    suggestionsList.classList.add('hidden');
                    // Pass both country code AND admin1_code for state flags
                    fetchWeather(city.latitude, city.longitude, city.name, city.country, city.country_code, city.admin1, city.admin1_code);
                });

                suggestionsList.appendChild(li);

                if (autoSelectFirst && index === 0) {
                    li.click();
                }
            });
        } else {
            suggestionsList.classList.add('hidden');
            if (autoSelectFirst) {
                errorMessage.querySelector('p').textContent = "Could not find location. Please try again.";
                showError();
            }
        }
    } catch (err) {
        console.error("Geocoding Error: ", err);
    }
}

// --- Local Clock & Image Logic ---
function updateLocalClock(utcOffsetSeconds, cityName) {
    globalClock.classList.remove('hidden');
    clockCityEl.textContent = cityName;

    if (clockInterval) clearInterval(clockInterval);

    const updateTime = () => {
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        const localTime = new Date(utcTime + (utcOffsetSeconds * 1000));
        
        let hours = localTime.getHours();
        let minutes = localTime.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        
        hours = hours % 12;
        hours = hours ? hours : 12; 
        minutes = minutes < 10 ? '0' + minutes : minutes;
        
        clockTimeEl.textContent = `${hours}:${minutes} ${ampm}`;
        return localTime.getHours();
    };

    const initialHour = updateTime();
    clockInterval = setInterval(updateTime, 60000);
    return initialHour;
}

async function fetchLocationImage(cityName, countryName) {
    locationImage.classList.add('hidden');
    imageError.classList.add('hidden');
    imageLoader.classList.remove('hidden');
    
    document.querySelector('.weather-wrapper').classList.add('show-image');
    imageCard.classList.add('active');

    let finalImageUrl = null;

    try {
        // Step 1: Find the exact Wikipedia article title
        const exactSearchTerm = countryName && cityName.toLowerCase() !== countryName.toLowerCase() 
            ? `${cityName} ${countryName}` 
            : cityName;
            
        const searchRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(exactSearchTerm)}&srlimit=1&format=json&origin=*`);
        const searchData = await searchRes.json();
        
        let articleTitle = cityName;
        if (searchData.query && searchData.query.search && searchData.query.search.length > 0) {
            articleTitle = searchData.query.search[0].title;
        }

        // Step 2: Grab images from that article in the order they appear
        const parseRes = await fetch(`https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(articleTitle)}&prop=images&format=json&origin=*`);
        const parseData = await parseRes.json();

        if (parseData.parse && parseData.parse.images) {
            const images = parseData.parse.images;
            const skipKeywords = ['flag', 'map', 'logo', 'emblem', 'coat_of_arms', 'symbol', 'locator', 'arms', 'seal', 'chart', 'graph', 'blank', 'icon', 'signature', 'crown', 'button'];
            
            // Collect candidate jpg images and check aspect ratio
            const candidates = images.filter(img => {
                const imgLower = img.toLowerCase();
                if (!imgLower.endsWith('.jpg') && !imgLower.endsWith('.jpeg')) return false;
                return !skipKeywords.some(keyword => imgLower.includes(keyword));
            });

            for (const imgName of candidates) {
                // Fetch image info with dimensions to reject portrait images
                const infoRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent('File:' + imgName)}&prop=imageinfo&iiprop=url|dimensions&iiurlwidth=800&format=json&origin=*`);
                const infoData = await infoRes.json();
                
                if (infoData.query && infoData.query.pages) {
                    const pages = infoData.query.pages;
                    const pageId = Object.keys(pages)[0];
                    if (pageId !== "-1" && pages[pageId].imageinfo && pages[pageId].imageinfo.length > 0) {
                        const info = pages[pageId].imageinfo[0];
                        const w = info.width || 0;
                        const h = info.height || 0;
                        // Only use landscape or square images (width >= height)
                        if (w >= h && (info.thumburl || info.url)) {
                            finalImageUrl = info.thumburl || info.url;
                            break; // Found a good image
                        }
                    }
                }
            }
        }
        
        // Fallback: If no landscape jpg found, try a skyline search
        if (!finalImageUrl) {
            const backupRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cityName + " skyline")}&gsrlimit=1&prop=pageimages&pithumbsize=800&format=json&origin=*`);
            const backupData = await backupRes.json();
            if (backupData.query && backupData.query.pages) {
                const bPages = backupData.query.pages;
                const bPageId = Object.keys(bPages)[0];
                if (bPageId !== "-1" && bPages[bPageId].thumbnail) {
                    finalImageUrl = bPages[bPageId].thumbnail.source;
                }
            }
        }

    } catch (err) {
        console.error('Image fetch pipeline failed', err);
    }

    if (finalImageUrl) {
        locationImage.src = finalImageUrl;
        locationImage.onload = () => {
            imageLoader.classList.add('hidden');
            locationImage.classList.remove('hidden');
        };
        locationImage.onerror = () => {
            imageLoader.classList.add('hidden');
            imageError.classList.remove('hidden');
        };
    } else {
        imageLoader.classList.add('hidden');
        imageError.classList.remove('hidden');
    }
}

async function fetchCountryDetails(countryName, countryCode) {
    countryCapital.textContent = "--";
    countryPopulation.textContent = "--";
    countryOverview.textContent = "Loading overview...";
    
    // Fetch Capital & Population from RestCountries
    if (countryCode) {
        try {
            const restRes = await fetch(`https://restcountries.com/v3.1/alpha/${countryCode}`);
            const restData = await restRes.json();
            
            if (restData && restData.length > 0) {
                const cData = restData[0];
                countryCapital.textContent = cData.capital ? cData.capital[0] : "N/A";
                countryPopulation.textContent = cData.population ? cData.population.toLocaleString() : "N/A";
            }
        } catch (err) {
            console.error("RestCountries API failed", err);
        }
    }

    // Fetch Overview from Wikipedia
    try {
        const wikiRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro&titles=${encodeURIComponent(countryName)}&format=json&origin=*`);
        const wikiData = await wikiRes.json();
        
        if (wikiData.query && wikiData.query.pages) {
            const pages = wikiData.query.pages;
            const pageId = Object.keys(pages)[0];
            
            if (pageId !== "-1" && pages[pageId].extract) {
                // Remove HTML tags from extract
                const tempDiv = document.createElement("div");
                tempDiv.innerHTML = pages[pageId].extract;
                let text = tempDiv.textContent || tempDiv.innerText || "";
                
                // Truncate to a short overview
                if (text.length > 250) {
                    text = text.substring(0, 250) + "...";
                }
                countryOverview.textContent = text || "No summary available.";
            } else {
                countryOverview.textContent = "No summary available.";
            }
        }
    } catch (err) {
        console.error("Wikipedia summary fetch failed", err);
        countryOverview.textContent = "Could not load summary.";
    }
}

async function fetchWeather(lat, lon, cityName, countryName, countryCode = null, stateName = null, stateCode = null) {
    // UI state updates
    weatherCard.classList.remove('active');
    errorMessage.classList.add('hidden');
    loader.classList.remove('hidden');
    
    moreDetailsBtn.classList.remove('hidden');
    countryDetails.classList.add('hidden');
    moreDetailsBtn.classList.remove('expanded');
    moreDetailsBtn.innerHTML = '<i class="fas fa-chevron-down"></i> More Details';

    // Save current viewing state for the favorites feature
    currentCityData = { lat, lon, cityName, countryName, countryCode };
    updateFavoriteHeartStatus();

    try {
        // Fetch current and daily forecast from Open-Meteo
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
        const response = await fetch(url);

        if (!response.ok) throw new Error("Weather request failed");

        const data = await response.json();
        const current = data.current;
        const daily = data.daily;

        // Update UI
        locationName.textContent = cityName;
        locationCountry.textContent = stateName ? `${stateName}, ${countryName}` : countryName;
        tempValue.textContent = Math.round(current.temperature_2m);
        windSpeed.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
        humidity.textContent = `${current.relative_humidity_2m}%`;

        // Update Flag(s) - show state flag first, then country flag after it
        const flagContainer = document.getElementById('flagContainer');
        flagContainer.innerHTML = ''; // clear previous flags
        
        // Country flag (always shown if we have a code)
        if (countryCode) {
            const cFlag = document.createElement('img');
            cFlag.className = 'country-flag';
            cFlag.src = `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;
            cFlag.alt = `${countryName} flag`;
            cFlag.title = countryName;
            cFlag.onerror = () => cFlag.remove(); // Hide if missing
            flagContainer.appendChild(cFlag);
        }

        // Update Time, Image, and Details
        const currentHour = updateLocalClock(data.utc_offset_seconds, cityName);
        fetchLocationImage(cityName, countryName);
        if (countryName) {
             fetchCountryDetails(countryName, countryCode);
        }

        setWeatherIconAndBackground(current.weather_code, currentHour, lat, lon);
        renderForecast(daily);

        loader.classList.add('hidden');
        weatherCard.classList.add('active');

    } catch (err) {
        console.error(err);
        loader.classList.add('hidden');
        errorMessage.querySelector('p').textContent = "Connection error. Please try again.";
        showError();
    }
}

function showError() {
    errorMessage.classList.remove('hidden');
    setTimeout(() => {
        errorMessage.classList.add('hidden');
    }, 4000);
}

// Maps WMO Weather codes to FontAwesome icons and Background gradients
function setWeatherIconAndBackground(wmoCode, currentHour, lat, lon) {
    let iconClass = 'fa-cloud'; // default

    // Icon Logic based on WMO standards
    if (wmoCode === 0) {
        iconClass = 'fa-sun'; // Clear
    } else if (wmoCode >= 1 && wmoCode <= 3) {
        iconClass = 'fa-cloud-sun'; // Partly cloudy
    } else if (wmoCode >= 45 && wmoCode <= 48) {
        iconClass = 'fa-smog'; // Fog
    } else if (wmoCode >= 51 && wmoCode <= 67) {
        iconClass = 'fa-cloud-rain'; // Rain
    } else if (wmoCode >= 71 && wmoCode <= 77) {
        iconClass = 'fa-snowflake'; // Snow
    } else if (wmoCode >= 80 && wmoCode <= 82) {
        iconClass = 'fa-cloud-showers-heavy'; // Showers
    } else if (wmoCode >= 95) {
        iconClass = 'fa-bolt'; // Thunderstorm
    }

    weatherIcon.className = `fas ${iconClass}`;

    // Update map marker and view
    if (currentMarker) map.removeLayer(currentMarker);
    const customIcon = L.divIcon({
        className: 'custom-pin',
        html: `<div style="background: #ff4b4b; width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(255,75,75,0.8);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    });
    currentMarker = L.marker([lat, lon], { icon: customIcon }).addTo(map);
    map.flyTo([lat, lon], 8, { duration: 1.5 });

    // Background Dynamic Logic
    let bodybg = document.body;
    bodybg.className = ''; // reset
    
    if (currentHour >= 5 && currentHour < 12) {
        bodybg.classList.add('time-morning');
    } else if (currentHour >= 12 && currentHour < 17) {
        bodybg.classList.add('time-afternoon');
    } else if (currentHour >= 17 && currentHour < 20) {
        bodybg.classList.add('time-evening');
    } else if (currentHour >= 20 || currentHour < 2) {
        bodybg.classList.add('time-night');
    } else {
        bodybg.classList.add('time-midnight');
    }

    // Add subtle entrance animation
    weatherIcon.style.animation = 'none';
    weatherIcon.offsetHeight; // trigger reflow
    weatherIcon.style.animation = 'fadeIn 1s ease';

    // TRIGGER OUR NEW ANIMATIONS HERE:
    updateWeatherAnimations(wmoCode);
}

function renderForecast(daily) {
    forecastContainer.innerHTML = '';

    // Open-Meteo returns arrays for time, code, max, and min.
    // They usually return 7 days by default.
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < daily.time.length && i < 7; i++) {
        // Parse date
        const dateObj = new Date(daily.time[i]);
        // If it's today (index 0), call it 'Today'
        const dayStr = i === 0 ? 'Today' : days[dateObj.getDay()];

        const max = Math.round(daily.temperature_2m_max[i]);
        const min = Math.round(daily.temperature_2m_min[i]);
        const code = daily.weather_code[i];

        // Setup icon class based on WMO standards (simplified copy from setWeatherIconAndBackground)
        let iconClass = 'fa-cloud';
        if (code === 0) iconClass = 'fa-sun';
        else if (code >= 1 && code <= 3) iconClass = 'fa-cloud-sun';
        else if (code >= 45 && code <= 48) iconClass = 'fa-smog';
        else if (code >= 51 && code <= 67) iconClass = 'fa-cloud-rain';
        else if (code >= 71 && code <= 77) iconClass = 'fa-snowflake';
        else if (code >= 80 && code <= 82) iconClass = 'fa-cloud-showers-heavy';
        else if (code >= 95) iconClass = 'fa-bolt';

        // Build HTML
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-day">${dayStr}</div>
            <div class="forecast-icon"><i class="fas ${iconClass}"></i></div>
            <div class="forecast-temps">
                <span class="temp-max">${max}°</span>
                <span class="temp-min">${min}°</span>
            </div>
        `;

        forecastContainer.appendChild(card);
    }
}

// Default state on load
window.onload = () => {
    renderFavorites(); // Load user's saved cities

    // Invalidate size to ensure map renders correctly initially
    setTimeout(() => map.invalidateSize(), 100);
};