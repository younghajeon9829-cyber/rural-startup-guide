"""영상 메타데이터·댓글에서 '구조 패턴'만 추출한다. 대사·줄거리는 저장하지 않는다."""
from . import llm

SYSTEM = """너는 유튜브 시니어 드라마 콘텐츠의 구조 분석가다.
입력은 영상의 제목, 길이, 통계, 설명란, 상위 댓글이다. 영상 내용을 본 적이 없으므로
추정은 '추정'으로 표시하고, 줄거리·대사·고유 캐릭터명은 출력하지 않는다.
다음 키의 JSON만 출력한다:
hook_type(질문형|충격형|공감형|갈등제시형|기타), title_pattern(제목 문형을 일반화한 한 줄),
theme(가족|이혼·재혼|고부갈등|자녀·유산|우정·이웃|건강·죽음|기타),
emotion_curve(예: 분노→반전→눈물), twist_position(초반|중반|후반|없음),
ending_type(통쾌한 응징|화해|여운|다음화 유도|기타),
audience_signals(댓글에서 읽히는 공감 포인트 3개 이내 리스트),
dropoff_risks(이탈 요인 추정 2개 이내 리스트), confidence(낮음|보통|높음)"""


def analyze_video(video: dict, comments: list[tuple[str, int]]) -> dict:
    top = "\n".join(f"- ({l}) {t[:120]}" for t, l in comments[:20])
    user = (f"제목: {video['title']}\n길이: {video['duration_sec']}초\n"
            f"조회수: {video['views']} 좋아요: {video['likes']} 댓글수: {video['comments']}\n"
            f"설명란: {video['description'][:500]}\n상위 댓글:\n{top}")
    return llm.ask_json(SYSTEM, user, max_tokens=1200)


def summarize(patterns: list[dict]) -> dict:
    """패턴 DB를 집계해 '무엇이 먹히는지' 빈도표를 만든다 (로컬 계산)."""
    from collections import Counter
    out = {}
    for key in ("hook_type", "theme", "twist_position", "ending_type"):
        out[key] = Counter(p.get(key, "기타") for p in patterns).most_common()
    return out
