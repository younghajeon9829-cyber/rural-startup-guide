"""생성 대본이 기존 텍스트(참고 요약·제목 등)와 과도하게 닮았는지 로컬에서 점검."""
import re


def _norm(t: str) -> str:
    return re.sub(r"[\s\W_]+", "", t.lower())


def shingles(text: str, n: int = 5) -> set[str]:
    s = _norm(text)
    return {s[i:i + n] for i in range(max(len(s) - n + 1, 0))}


def jaccard(a: str, b: str, n: int = 5) -> float:
    sa, sb = shingles(a, n), shingles(b, n)
    if not sa or not sb:
        return 0.0
    return len(sa & sb) / len(sa | sb)


def containment(script: str, ref: str, n: int = 5) -> float:
    """script 조각 중 ref에 그대로 들어있는 비율 (베낌 탐지에 jaccard보다 민감)."""
    ss, sr = shingles(script, n), shingles(ref, n)
    return len(ss & sr) / len(ss) if ss else 0.0


def check(script: str, references: list[str], limit: float = 0.15) -> list[dict]:
    """limit 초과 항목을 반환. 빈 리스트면 통과."""
    return [dict(ref_index=i, containment=round(c, 3))
            for i, r in enumerate(references)
            if (c := containment(script, r)) > limit]


LENGTH = {"shorts": (250, 450), "long": (2500, 5500)}  # 공백 제외 글자 수 가이드


def check_length(script: str, fmt: str) -> str | None:
    n = len(re.sub(r"\s", "", script))
    lo, hi = LENGTH[fmt]
    return None if lo <= n <= hi else f"길이 {n}자: {fmt} 권장 {lo}~{hi}자"
