import csv
import random
import math

def generate_weather_data(filename, num_points=5000):
    print(f"Generating {num_points} simulated data points...")
    
    with open(filename, 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['lat', 'lon', 'temperature'])
        
        for _ in range(num_points):
            lat = random.uniform(-90, 90)
            lon = random.uniform(-180, 180)
            
            # Simple temperature model: hottest at equator (0 lat), coldest at poles (+/- 90 lat)
            # Base temp is between -30C and 35C depending on latitude
            # Use cosine to create a smooth curve from equator to poles
            base_temp = 35 - 65 * (1 - math.cos(math.radians(lat)))
            
            # Add some noise for realism
            noise = random.uniform(-5, 5)
            temperature = base_temp + noise
            
            writer.writerow([round(lat, 2), round(lon, 2), round(temperature, 1)])
            
    print(f"Data saved to {filename}")

if __name__ == "__main__":
    generate_weather_data('weather_data.csv')
