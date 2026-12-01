"""
Location Utilities
Generates a Google Maps link for a given latitude/longitude,
included in emergency alert emails, SMS, and calls.
"""

def generate_google_maps_link(latitude, longitude):
    if latitude is None or longitude is None:
        return "location unavailable"
    return f"https://www.google.com/maps?q={latitude},{longitude}"
