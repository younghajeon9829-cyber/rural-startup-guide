"""데이터 검증: 출처·기준일·검증여부 필드가 있는지 확인한다.
사용법: python3 -I scripts/validate.py
"""
import json, pathlib, sys

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
errors, warnings = [], []

def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))

def check_records(file, records, need_source=True):
    for i, r in enumerate(records):
        tag = f"{file}[{i}] {r.get('id', r.get('year', ''))}"
        if "verified" not in r:
            errors.append(f"{tag}: verified 필드 없음")
        if need_source and "source" not in r:
            errors.append(f"{tag}: source 필드 없음")
        if r.get("verified") is True and not r.get("source"):
            errors.append(f"{tag}: verified=true인데 source 없음")
        if r.get("source_type") == "secondary" and r.get("verified") is True:
            errors.append(f"{tag}: 2차 자료는 verified=true 불가")

regions = load("regions.json")["regions"]
if len(regions) != 17:
    errors.append(f"regions.json: 시·도 수 {len(regions)} (17 기대)")
region_ids = {r["id"] for r in regions}

check_records("jobs.json", load("jobs.json")["jobs"])
check_records("exams.json", load("exams.json")["exams"])
stats = load("stats.json")
check_records("stats.json national", stats["national"])
check_records("stats.json by_region", stats["by_region"])
for r in stats["by_region"]:
    if r["region_id"] not in region_ids:
        errors.append(f"stats.json: 알 수 없는 region_id {r['region_id']}")
for r in stats["national"]:
    if r.get("quota") and r.get("applicants") and r.get("ratio"):
        calc = r["applicants"] / r["quota"]
        if abs(calc - r["ratio"]) > 0.1:
            errors.append(f"stats.json {r['year']}: 경쟁률 {r['ratio']} != 계산값 {calc:.2f}")

unverified = sum(
    1 for f, k in [("jobs.json", "jobs"), ("exams.json", "exams")]
    for r in load(f)[k] if not r.get("verified")
)
warnings.append(f"미검증 레코드(jobs·exams): {unverified}건")

for w in warnings: print("주의:", w)
for e in errors: print("오류:", e)
sys.exit(1 if errors else 0)
