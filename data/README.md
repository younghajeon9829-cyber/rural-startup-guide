# 데이터 틀 (1단계)

모든 레코드는 `source`(출처 URL), `source_type`(primary/secondary), `as_of`(기준일), `verified`(확인 여부)를 갖는다.
`verified: true`는 공식 1차 자료(법령, 공고문, 행안부 자료)로 확인한 경우에만 쓴다. 언론 보도 등 2차 자료는 `verified: false`로 둔다.

| 파일 | 내용 | 현재 상태 |
|---|---|---|
| regions.json | 17개 시·도 | 목록 작성, 미검증 |
| jobs.json | 직렬 | 일반적 구분 10개, 미검증 |
| exams.json | 시험 일정 | 2026년 필기(2차 자료), 2027년 계획은 미확인 |
| stats.json | 선발인원·경쟁률 | 전국 2026 및 일부 2차 자료, 시·도별 표 없음 |
| residency.json | 거주요건 | 비어 있음 |
| sources.json | 확인해야 할 1차 출처 | 접속 차단으로 미확인 |

검증: `python3 -I scripts/validate.py`
