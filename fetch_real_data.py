import csv
import requests
import time

def fetch_weather_grid(output_filename="real_weather_data.csv"):
    print("Preparing to fetch real global weather data from Open-Meteo...")
    
    # We will create a grid of coordinates around the world.
    # To respect API limits (10,000/day), we shouldn't query every single degree.
    # A 10x10 degree grid gives us 36 * 18 = 648 points, which is plenty for a heatmap!
    
    latitudes = range(-90, 91, 10)
    longitudes = range(-180, 181, 10)
    
    # The Open-Meteo API accepts a comma-separated list of lats and lons to batch requests.
    # This is much faster and uses fewer API calls than 1 by 1.
    
    print(f"Generating data for {len(latitudes) * len(longitudes)} global coordinates...")
    
    with open(output_filename, 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['lat', 'lon', 'temperature'])
        
        # Batch by latitude (all longitudes for a given latitude) to keep URL length reasonable
        for lat in latitudes:
            batch_lats = [str(lat)] * len(longitudes)
            batch_lons = [str(lon) for lon in longitudes]
            
            lat_str = ",".join(batch_lats)
            lon_str = ",".join(batch_lons)
            
            # API endpoint for obtaining current current temperatures
            url = f"https://api.open-meteo.com/v1/forecast?latitude={lat_str}&longitude={lon_str}&current=temperature_2m"
            
            try:
                response = requests.get(url)
                response.raise_for_status()
                data = response.json()
                
                # The response will be a list of results when batching
                if isinstance(data, list):
                    for i, result in enumerate(data):
                        temp = result.get('current', {}).get('temperature_2m')
                        if temp is not None:
                            writer.writerow([lat, longitudes[i], temp])
                else: 
                     # fallback in case of single result formatting change
                     temp = data.get('current', {}).get('temperature_2m')
                     if temp is not None:
                         # though batching should return a list, if not we log only the first
                         writer.writerow([lat, longitudes[0], temp])
                         
                print(f"Fetched data for latitude {lat}°")
                # Sleep briefly to avoid hammering the free API server too hard (rate limit)
                time.sleep(0.5) 
                
            except requests.exceptions.RequestException as e:
                print(f"Failed to fetch data for latitude {lat}: {e}")
                
    print(f"\nSuccess! Real global weather data saved to {output_filename}")

if __name__ == "__main__":
    fetch_weather_grid()
