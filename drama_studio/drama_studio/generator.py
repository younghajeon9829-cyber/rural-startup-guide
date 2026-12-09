from . import llm
from .analyzer import summarize

BIBLE_SYS = """너는 50~70대 시청자용 드라마 작가다. 입력된 '성과 패턴 요약'은 구조 참고용이며,
특정 영상의 줄거리·대사·캐릭터를 모방하지 않는다. 독창적인 인물과 사건으로 시리즈 바이블을 쓴다.
JSON 키: title, logline, characters[{name,age,role,want,flaw}], world, arc(회차별 한 줄 리스트),
tone, taboo(피할 표현·소재)"""

SCRIPT_SYS = """너는 시니어 드라마 대본 작가다. 시리즈 바이블과 회차 번호를 받아 대본을 쓴다.
규칙: 쉬운 구어체, 한 장면 한 감정, 첫 문장이 훅. 등장인물 나이·말투 일관성 유지.
출력은 '[장면N] 지문' 과 '이름: 대사' 형식의 순수 텍스트."""

SPEC = {
    "shorts": "60초 쇼츠(공백 제외 250~450자). 첫 3초 훅, 마지막은 다음 화 유도 또는 여운.",
    "long": "8~12분 롱폼(공백 제외 2500~5500자). 5~8개 장면, 중반 반전 1회, 후반 감정 해소.",
}


def make_bible(patterns: list[dict], seed: str, fmt: str) -> dict:
    user = (f"포맷: {fmt}\n사용자 소재: {seed}\n성과 패턴 요약(빈도): {summarize(patterns)}\n"
            f"추천 훅/엔딩은 빈도 상위를 우선하되 그대로 복제하지 말 것.")
    return llm.ask_json(BIBLE_SYS, user, max_tokens=3000)


def write_episode(bible: dict, ep: int, fmt: str) -> str:
    user = f"시리즈 바이블: {bible}\n회차: {ep}\n사양: {SPEC[fmt]}"
    return llm.ask(SCRIPT_SYS, user, max_tokens=6000)
