import argparse
import json
from pathlib import Path

from . import analyzer, collector, db, generator, similarity


def cmd_collect(a):
    con = db.connect(a.db)
    videos = collector.search_videos(a.query, a.n, duration=a.duration)
    for v in videos:
        db.upsert_video(con, v)
        db.add_comments(con, v["id"], collector.fetch_top_comments(v["id"], 50))
    print(f"{len(videos)}편 수집 완료")


def cmd_analyze(a):
    con = db.connect(a.db)
    done = {r[0] for r in con.execute("SELECT video_id FROM patterns")}
    for v in con.execute("SELECT * FROM videos"):
        if v["id"] in done:
            continue
        cs = [(r["text"], r["likes"]) for r in
              con.execute("SELECT * FROM comments WHERE video_id=?", (v["id"],))]
        p = analyzer.analyze_video(dict(v), cs)
        db.save_pattern(con, v["id"], collector.format_of(v["duration_sec"]), p)
        print("분석:", v["title"][:40])


def cmd_report(a):
    con = db.connect(a.db)
    ps = db.load_patterns(con, a.format)
    print(json.dumps(analyzer.summarize(ps), ensure_ascii=False, indent=2))


def cmd_write(a):
    con = db.connect(a.db)
    ps = db.load_patterns(con, a.format)
    if len(ps) < 5:
        print(f"경고: 패턴 {len(ps)}건뿐이라 신뢰도가 낮습니다(권장 30건 이상).")
    bible = generator.make_bible(ps, a.seed, a.format)
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "bible.json").write_text(json.dumps(bible, ensure_ascii=False, indent=2))
    refs = [r["title"] + " " + (r["description"] or "")
            for r in con.execute("SELECT title, description FROM videos")]
    for ep in range(1, a.episodes + 1):
        script = generator.write_episode(bible, ep, a.format)
        issues = similarity.check(script, refs)
        warn = similarity.check_length(script, a.format)
        (out / f"ep{ep:02d}.txt").write_text(script)
        print(f"ep{ep}: 유사도 {'통과' if not issues else '재작성 필요 ' + str(issues)}"
              + (f" / {warn}" if warn else ""))


def main():
    p = argparse.ArgumentParser(prog="drama_studio")
    p.add_argument("--db", default="data/drama.db")
    sub = p.add_subparsers(required=True)
    c = sub.add_parser("collect"); c.add_argument("query"); c.add_argument("-n", type=int, default=25)
    c.add_argument("--duration", choices=["short", "medium", "long"]); c.set_defaults(f=cmd_collect)
    c = sub.add_parser("analyze"); c.set_defaults(f=cmd_analyze)
    c = sub.add_parser("report"); c.add_argument("--format", choices=["shorts", "long"]); c.set_defaults(f=cmd_report)
    c = sub.add_parser("write"); c.add_argument("seed", help="내 소재 한 줄")
    c.add_argument("--format", choices=["shorts", "long"], default="shorts")
    c.add_argument("--episodes", type=int, default=3); c.add_argument("--out", default="out")
    c.set_defaults(f=cmd_write)
    a = p.parse_args(); a.f(a)


if __name__ == "__main__":
    main()
