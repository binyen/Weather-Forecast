const https = require('https');

async function fetchWiki(queryStr) {
    return new Promise((resolve, reject) => {
        https.get(`https://en.wikipedia.org/w/api.php?` + queryStr, (resp) => {
            let data = '';
            resp.on('data', (chunk) => data += chunk);
            resp.on('end', () => resolve(JSON.parse(data)));
        }).on("error", reject);
    });
}

async function test(cityName, countryName) {
    console.log(`\n--- Testing ${cityName}, ${countryName} ---`);
    const exactSearchTerm = countryName && cityName.toLowerCase() !== countryName.toLowerCase() 
        ? `${cityName} ${countryName}` 
        : cityName;
        
    console.log("Search term:", exactSearchTerm);
    const searchData = await fetchWiki(`action=query&list=search&srsearch=${encodeURIComponent(exactSearchTerm)}&srlimit=1&format=json`);
    
    let articleTitle = cityName;
    if (searchData.query && searchData.query.search && searchData.query.search.length > 0) {
        articleTitle = searchData.query.search[0].title;
    }
    console.log("Found Article:", articleTitle);

    const parseData = await fetchWiki(`action=parse&page=${encodeURIComponent(articleTitle)}&prop=images&format=json`);
    
    if (parseData.parse && parseData.parse.images) {
        const images = parseData.parse.images;
        console.log("Total images inside article:", images.length);
        const skipKeywords = ['flag', 'map', 'logo', 'emblem', 'coat_of_arms', 'symbol', 'locator', 'arms', 'seal', 'chart', 'graph', 'blank', 'icon', 'signature', 'crown', 'button', 'svg', 'png'];
        
        for (const img of images) {
            const imgLower = img.toLowerCase();
            if (imgLower.endsWith('.jpg') || imgLower.endsWith('.jpeg')) {
                const isBad = skipKeywords.some(keyword => imgLower.includes(keyword));
                if (!isBad) {
                    console.log("✅ Selected Image:", img);
                    return;
                } else {
                    console.log("❌ Skipped Image (Bad keyword):", img);
                }
            } else {
                console.log("❌ Skipped Image (Not jpg):", img);
            }
        }
        console.log("❌ No valid images found from parser.");
    } else {
        console.log("❌ Failed to parse page images.");
    }
}

async function run() {
    await test("Taiwan", "Taiwan");
    await test("Taiping", "Malaysia");
    await test("Kulim", "Malaysia");
}

run();
