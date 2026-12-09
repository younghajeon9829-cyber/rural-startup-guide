"""YouTube Data API v3로 메타데이터·댓글만 수집한다 (영상/자막 다운로드 없음)."""
import json
import os
import re
import urllib.parse
import urllib.request

API = "https://www.googleapis.com/youtube/v3"


def _get(path, **params):
    params["key"] = os.environ["YOUTUBE_API_KEY"]
    url = f"{API}/{path}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def parse_duration(iso: str) -> int:
    m = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    if not m:
        return 0
    h, mi, s = (int(x or 0) for x in m.groups())
    return h * 3600 + mi * 60 + s


def search_videos(query, max_results=25, duration=None, region="KR"):
    """duration: 'short'(<4분) | 'medium' | 'long'(>20분) | None"""
    p = dict(part="snippet", q=query, type="video", order="viewCount",
             maxResults=max_results, regionCode=region, relevanceLanguage="ko")
    if duration:
        p["videoDuration"] = duration
    ids = [i["id"]["videoId"] for i in _get("search", **p).get("items", [])]
    return fetch_details(ids)


def fetch_details(ids):
    out = []
    for i in range(0, len(ids), 50):
        data = _get("videos", part="snippet,contentDetails,statistics",
                    id=",".join(ids[i:i + 50]))
        for it in data.get("items", []):
            s, st = it["snippet"], it.get("statistics", {})
            out.append(dict(
                id=it["id"], title=s["title"], channel=s["channelTitle"],
                published=s["publishedAt"],
                duration_sec=parse_duration(it["contentDetails"]["duration"]),
                views=int(st.get("viewCount", 0)), likes=int(st.get("likeCount", 0)),
                comments=int(st.get("commentCount", 0)),
                description=s.get("description", "")))
    return out


def fetch_top_comments(video_id, n=50):
    try:
        data = _get("commentThreads", part="snippet", videoId=video_id,
                    order="relevance", maxResults=min(n, 100), textFormat="plainText")
    except Exception:  # 댓글 비활성화 등
        return []
    return [(c["snippet"]["topLevelComment"]["snippet"]["textDisplay"],
             c["snippet"]["topLevelComment"]["snippet"]["likeCount"])
            for c in data.get("items", [])]


def format_of(duration_sec: int) -> str:
    return "shorts" if duration_sec <= 180 else "long"
