"""
User-Agent parser — extracts browser, OS, device type and device name
from a raw UA string without external dependencies.
"""
import re


def parse_user_agent(ua: str) -> dict:
    ua = ua or ""
    result = {
        "browser": "Unknown",
        "os": "Unknown",
        "device_type": "desktop",
        "device_name": "Unknown Device",
    }

    # ── Device type detection (must come before OS) ──
    # iPhone is always mobile
    if "iPhone" in ua:
        result["device_type"] = "mobile"
    # iPad is always tablet (even when sending "Macintosh" UA)
    elif "iPad" in ua:
        result["device_type"] = "tablet"
    # Android without "Mobile" = tablet, with "Mobile" = phone
    elif "Android" in ua:
        if "Mobile" in ua:
            result["device_type"] = "mobile"
        else:
            result["device_type"] = "tablet"
    # Everything else with "Mobile" keyword
    elif "Mobile" in ua:
        result["device_type"] = "mobile"
    else:
        result["device_type"] = "desktop"

    # ── OS detection (check iPhone/iPad BEFORE Macintosh) ──
    if "iPhone" in ua:
        m = re.search(r"iPhone OS (\d+[_\.]\d+(?:[_\.]\d+)?)", ua)
        if m:
            ver = m.group(1).replace("_", ".")
            result["os"] = f"iOS {ver}"
        else:
            result["os"] = "iOS"
    elif "iPad" in ua:
        m = re.search(r"CPU OS (\d+[_\.]\d+(?:[_\.]\d+)?)", ua)
        if m:
            ver = m.group(1).replace("_", ".")
            result["os"] = f"iPadOS {ver}"
        else:
            result["os"] = "iPadOS"
    elif "Android" in ua:
        m = re.search(r"Android (\d+(?:\.\d+)?)", ua)
        if m:
            result["os"] = f"Android {m.group(1)}"
        else:
            result["os"] = "Android"
    elif "Windows NT" in ua:
        nt_map = {
            "10.0": "Windows 10/11",
            "6.3": "Windows 8.1",
            "6.2": "Windows 8",
            "6.1": "Windows 7",
        }
        m = re.search(r"Windows NT (\d+\.\d+)", ua)
        if m:
            result["os"] = nt_map.get(m.group(1), f"Windows")
        else:
            result["os"] = "Windows"
    elif "Macintosh" in ua or "Mac OS X" in ua:
        m = re.search(r"Mac OS X (\d+[_\.]\d+(?:[_\.]\d+)?)", ua)
        if m:
            ver = m.group(1).replace("_", ".")
            result["os"] = f"macOS {ver}"
        else:
            result["os"] = "macOS"
    elif "CrOS" in ua:
        result["os"] = "Chrome OS"
    elif "Linux" in ua:
        result["os"] = "Linux"

    # ── Browser detection (order matters: specific before generic) ──
    if "Edg/" in ua or "EdgA/" in ua or "Edge/" in ua:
        m = re.search(r"Edg[eA]?/(\d+)", ua)
        result["browser"] = f"Edge {m.group(1)}" if m else "Edge"
    elif "OPR/" in ua or "Opera" in ua:
        m = re.search(r"OPR/(\d+)", ua)
        result["browser"] = f"Opera {m.group(1)}" if m else "Opera"
    elif "YaBrowser" in ua:
        result["browser"] = "Yandex"
    elif "SamsungBrowser" in ua:
        m = re.search(r"SamsungBrowser/(\d+)", ua)
        result["browser"] = f"Samsung Internet {m.group(1)}" if m else "Samsung Internet"
    elif "Firefox/" in ua:
        m = re.search(r"Firefox/(\d+)", ua)
        result["browser"] = f"Firefox {m.group(1)}" if m else "Firefox"
    elif "CriOS/" in ua:
        m = re.search(r"CriOS/(\d+)", ua)
        result["browser"] = f"Chrome {m.group(1)}" if m else "Chrome"
    elif "FxiOS/" in ua:
        m = re.search(r"FxiOS/(\d+)", ua)
        result["browser"] = f"Firefox {m.group(1)}" if m else "Firefox"
    elif "Chrome/" in ua and "Safari/" in ua:
        m = re.search(r"Chrome/(\d+)", ua)
        result["browser"] = f"Chrome {m.group(1)}" if m else "Chrome"
    elif "Safari/" in ua and "Version/" in ua:
        m = re.search(r"Version/(\d+(?:\.\d+)?)", ua)
        result["browser"] = f"Safari {m.group(1)}" if m else "Safari"
    elif "Safari/" in ua:
        result["browser"] = "Safari"

    # ── Device name ──
    if result["device_type"] == "mobile":
        if "iPhone" in ua:
            result["device_name"] = "iPhone"
        elif "Android" in ua:
            m = re.search(r";\s*([^;)]+?)\s*Build/", ua)
            if m:
                result["device_name"] = m.group(1).strip()
            else:
                result["device_name"] = "Android Phone"
        else:
            result["device_name"] = "Mobile Device"
    elif result["device_type"] == "tablet":
        if "iPad" in ua:
            result["device_name"] = "iPad"
        elif "Android" in ua:
            m = re.search(r";\s*([^;)]+?)\s*Build/", ua)
            if m:
                result["device_name"] = m.group(1).strip()
            else:
                result["device_name"] = "Android Tablet"
        else:
            result["device_name"] = "Tablet"
    else:
        os_name = result["os"]
        if "Windows" in os_name:
            result["device_name"] = "Windows PC"
        elif "macOS" in os_name or "Mac" in os_name:
            result["device_name"] = "Mac"
        elif "Chrome OS" in os_name:
            result["device_name"] = "Chromebook"
        elif "Linux" in os_name:
            result["device_name"] = "Linux PC"
        else:
            result["device_name"] = "Desktop"

    return result
