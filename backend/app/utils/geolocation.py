"""
IP Geolocation — resolves IP address to city + country using ip-api.com (free, no key).
Falls back gracefully if the service is unavailable.
"""
import urllib.request
import json


def get_location_from_ip(ip: str) -> str | None:
    """
    Returns "City, Country" string or None if lookup fails.
    Skips private/local IPs.
    """
    if not ip or ip in ("127.0.0.1", "::1", "localhost", "0.0.0.0"):
        return None

    # Skip private IP ranges
    if ip.startswith(("10.", "172.16.", "172.17.", "172.18.", "172.19.",
                      "172.20.", "172.21.", "172.22.", "172.23.", "172.24.",
                      "172.25.", "172.26.", "172.27.", "172.28.", "172.29.",
                      "172.30.", "172.31.", "192.168.", "fc", "fd", "fe80")):
        return None

    try:
        url = f"http://ip-api.com/json/{ip}?fields=status,city,country"
        req = urllib.request.Request(url, headers={"User-Agent": "EventApp/1.0"})
        with urllib.request.urlopen(req, timeout=3) as resp:
            data = json.loads(resp.read().decode())
            if data.get("status") == "success":
                city = data.get("city", "")
                country = data.get("country", "")
                if city and country:
                    return f"{city}, {country}"
                return country or city or None
    except Exception:
        pass

    return None
