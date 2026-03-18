import requests
import urllib.parse

def fetch_wiki(query_str):
    url = f"https://en.wikipedia.org/w/api.php?{query_str}"
    header = {'User-Agent': 'Mozilla/5.0'} 
    resp = requests.get(url, headers=header)
    return resp.json()

def test(city, country):
    print(f"\n--- Testing {city}, {country} ---")
    exact_term = f"{city} {country}" if country and city.lower() != country.lower() else city
    
    search_data = fetch_wiki(f"action=query&list=search&srsearch={urllib.parse.quote(exact_term)}&srlimit=1&format=json")
    
    article_title = city
    if "query" in search_data and "search" in search_data["query"] and len(search_data["query"]["search"]) > 0:
        article_title = search_data["query"]["search"][0]["title"]
        
    print(f"Found Article: {article_title}")
    
    parse_data = fetch_wiki(f"action=parse&page={urllib.parse.quote(article_title)}&prop=images&format=json")
    if "parse" in parse_data and "images" in parse_data["parse"]:
        images = parse_data["parse"]["images"]
        skip_keywords = ['flag', 'map', 'logo', 'emblem', 'coat_of_arms', 'symbol', 'locator', 'arms', 'seal', 'chart', 'graph', 'blank', 'icon', 'signature', 'crown', 'button', 'svg', 'png']
        for img in images:
            img_lower = img.lower()
            if img_lower.endswith('.jpg') or img_lower.endswith('.jpeg'):
                if not any(k in img_lower for k in skip_keywords):
                    print(f"SELECTED: {img}")
                    return
                else:
                    print(f"SKIPPED (bad): {img}")
            else:
                pass
                # print(f"SKIPPED (format): {img}")
        print("NO VALID IMAGES FOUND")
        
        # fallback test
        backup_data = fetch_wiki(f"action=query&generator=search&gsrsearch={urllib.parse.quote(city + ' skyline')}&gsrlimit=1&prop=pageimages&format=json")
        if "query" in backup_data and "pages" in backup_data["query"]:
            for pid, page in backup_data["query"]["pages"].items():
                if "thumbnail" in page:
                    print(f"FALLBACK SELECTED: {page['title']} - {page['thumbnail']['source']}")
    else:
        print("FAILED TO PARSE")

test('Taiwan', 'Taiwan')
test('Taiping', 'Malaysia')
test('Kulim', 'Malaysia')
