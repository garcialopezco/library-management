from datetime import datetime
import zoneinfo


def get_now_bogota() -> datetime:
    return datetime.now(zoneinfo.ZoneInfo("America/Bogota"))


def get_today_bogota() -> datetime.date:
    return get_now_bogota().date()
