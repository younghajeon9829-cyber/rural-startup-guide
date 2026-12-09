from drama_studio import analyzer, collector, db, similarity


def test_parse_duration():
    assert collector.parse_duration("PT1M5S") == 65
    assert collector.parse_duration("PT1H2M3S") == 3723
    assert collector.parse_duration("PT45S") == 45
    assert collector.format_of(59) == "shorts" and collector.format_of(600) == "long"


def test_similarity_detects_copy_and_passes_original():
    ref = "며느리가 시어머니의 유산을 몰래 팔아버린 사실을 알게 된 아들은 말없이 집을 나섰다"
    copy = "그날 며느리가 시어머니의 유산을 몰래 팔아버린 사실을 알게 된 아들은 말없이 떠났다"
    orig = "텃밭에서 막 캔 감자를 건네던 옆집 할머니가 갑자기 손을 떨기 시작했다"
    assert similarity.check(copy, [ref])
    assert similarity.check(orig, [ref]) == []


def test_length_check():
    assert similarity.check_length("가" * 300, "shorts") is None
    assert "권장" in similarity.check_length("가" * 50, "shorts")


def test_db_and_summary(tmp_path):
    con = db.connect(tmp_path / "t.db")
    db.save_pattern(con, "a", "shorts", {"hook_type": "충격형", "theme": "가족"})
    db.save_pattern(con, "b", "shorts", {"hook_type": "충격형", "theme": "고부갈등"})
    db.save_pattern(con, "c", "long", {"hook_type": "공감형"})
    ps = db.load_patterns(con, "shorts")
    assert len(ps) == 2
    assert analyzer.summarize(ps)["hook_type"][0] == ("충격형", 2)
