import pytest

from travel_ai.compare import compare_profiles
from travel_ai.quiz import build_profile

# 나: 산(트레킹), 카페 투어, 온천 / 동행자: 카페 투어, 쇼핑, 온천
ME = build_profile({"0": [0], "3": [2], "8": [1]})
FRIEND = build_profile({"3": [2], "7": [0], "8": [1]})


def test_common_and_different():
    result = compare_profiles({"me": ME, "friend": FRIEND})

    assert [c["name"] for c in result["common"]] == ["온천·스파", "카페 투어"]
    assert result["common"][0]["liked_by"] == ["me", "friend"]
    assert {c["name"]: c["liked_by"] for c in result["different"]} == {
        "트레킹·등산": ["me"],
        "쇼핑 유형": ["friend"],
    }


def test_match_rate_is_jaccard():
    # 교집합 2개 / 합집합 4개
    assert compare_profiles({"me": ME, "friend": FRIEND})["match_rate"] == 0.5
    assert compare_profiles({"me": ME, "copy": ME})["match_rate"] == 1.0


def test_category_gaps_sorted_desc():
    gaps = compare_profiles({"me": ME, "friend": FRIEND})["category_gaps"]

    assert [g["gap"] for g in gaps] == sorted((g["gap"] for g in gaps), reverse=True)
    by_category = {g["category"]: g for g in gaps}
    assert by_category["관광"]["scores"] == {"me": pytest.approx(1 / 3), "friend": 0.0}
    assert by_category["미식"]["gap"] == 0.0


def test_three_people_common_requires_everyone():
    third = build_profile({"3": [2]})
    result = compare_profiles({"me": ME, "friend": FRIEND, "third": third})

    assert [c["name"] for c in result["common"]] == ["카페 투어"]
    assert result["match_rate"] == pytest.approx((0.5 + 1 / 3 + 1 / 3) / 3)


def test_requires_two_people():
    with pytest.raises(ValueError):
        compare_profiles({"me": ME})
