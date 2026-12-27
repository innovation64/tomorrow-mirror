"""Wikipedia's "Current events" pages, each as it stood at a chosen moment."""
import datetime
import json
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://en.wikipedia.org/w/api.php?"
HEADERS = {"User-Agent": "backtest-dataset-builder/0.1"}


def fetch(before, day, pause=5):
    """The page for `day`, at the last revision saved before the start of `before` (both dates)."""
    query = dict(action="query", prop="revisions", titles=f"Portal:Current events/{day.year} {day:%B} {day.day}",
                 rvlimit=1, rvstart=f"{before}T00:00:00Z", rvdir="older", rvprop="ids|content", rvslots="main",
                 format="json", formatversion=2)
    for _ in range(8):
        time.sleep(pause)
        try:
            request = urllib.request.Request(API + urllib.parse.urlencode(query), headers=HEADERS)
            page = json.load(urllib.request.urlopen(request, timeout=30))["query"]["pages"][0]
            if not page.get("revisions"):
                return {"revision": None, "text": ""}
            revision = page["revisions"][0]
            return {"revision": revision["revid"], "text": revision["slots"]["main"]["content"]}
        except urllib.error.HTTPError as error:
            time.sleep(int(error.headers.get("Retry-After") or 60) + 1)
        except OSError:
            time.sleep(10)
    raise SystemExit(f"Wikipedia did not answer for {day}. Try again later.")


def week_before(date, pause=1):
    """News items from the seven days before `date`, newest first."""
    from .news import parse_day
    date = datetime.date.fromisoformat(date)
    items = []
    for i in range(1, 8):
        day = date - datetime.timedelta(i)
        items += parse_day(fetch(date, day, pause)["text"], day.isoformat())
    return items
