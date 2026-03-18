import sys

# Try to import required libraries
try:
    import pandas as pd
    import plotly.express as px
except ImportError:
    print("Error: Missing required libraries. Please install them using:")
    print("pip install pandas plotly")
    sys.exit(1)

def create_heatmap(csv_file, output_html):
    print(f"Reading data from {csv_file}...")
    
    try:
        # Read the generated data
        df = pd.read_csv(csv_file)
    except FileNotFoundError:
        print(f"Error: {csv_file} not found. Please run generate_data.py first.")
        sys.exit(1)
        
    print("Generating the interactive heatmap...")
    
    # Create the density mapbox (heatmap)
    fig = px.density_mapbox(
        df, 
        lat='lat', 
        lon='lon', 
        z='temperature', 
        radius=10,
        center=dict(lat=0, lon=0), 
        zoom=1,
        mapbox_style="carto-darkmatter",
        color_continuous_scale="Inferno",
        title="Simulated Global Weather Heatmap",
        labels={'temperature': 'Temperature (°C)'}
    )
    
    # Add beautiful styling and layout
    fig.update_layout(
        margin={"r":0, "t":50, "l":0, "b":0},
        paper_bgcolor="rgba(17,17,17,1)", # Dark background
        plot_bgcolor="rgba(17,17,17,1)",
        font=dict(color="white")
    )

    # Save to HTML file
    fig.write_html(output_html)
    print(f"Beautiful heatmap has been saved to: {output_html}")
    print(f"Open {output_html} in your web browser to view it!")

if __name__ == "__main__":
    input_file = 'weather_data.csv'
    if len(sys.argv) > 1:
        input_file = sys.argv[1]
    
    output_html = 'heatmap.html'
    if len(sys.argv) > 2:
        output_html = sys.argv[2]
        
    create_heatmap(input_file, output_html)
