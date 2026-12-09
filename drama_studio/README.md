# drama_studio (개인용 시니어 드라마 기획 도구)

설계: `docs/DESIGN.md`

```bash
pip install -r requirements.txt
export YOUTUBE_API_KEY=... ANTHROPIC_API_KEY=...
python -m drama_studio collect "시니어 드라마 사연" -n 30 --duration short   # 메타데이터·댓글 수집
python -m drama_studio analyze                                              # 구조 패턴 추출
python -m drama_studio report --format shorts                               # 빈도 리포트
python -m drama_studio write "귀농 부부와 이웃 갈등" --format shorts --episodes 3
python -m pytest                                                            # 로컬 테스트(키 불필요)
```
수집은 공식 API 응답만 사용하며 영상·자막을 내려받지 않습니다. 결과물은 사람이 검수 후 업로드하세요.
