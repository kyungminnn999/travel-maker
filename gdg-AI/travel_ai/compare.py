"""동행자 취향 비교 (S08 이후, 일정 생성 전 단계).

quiz.build_profile 결과를 동행자별로 받아
- 일치도 (concept 집합의 쌍별 Jaccard 평균)
- 공통 컨셉 (모두가 고름) -> 공통 일정 후보
- 다른 컨셉 (일부만 고름) -> 분리/번갈아 일정 후보
- 대분류별 선호 차이 (클수록 의견 충돌 가능성이 큰 영역)
을 계산한다.
"""

from itertools import combinations

from .taxonomy import CATEGORIES, CONCEPTS


def compare_profiles(profiles: dict[str, dict]) -> dict:
    """profiles: {참여자 id: build_profile 결과}. 참여자는 2명 이상."""
    if len(profiles) < 2:
        raise ValueError("비교하려면 참여자가 2명 이상이어야 합니다.")

    picked = {pid: {c["name"]: c["count"] for c in p["concepts"]} for pid, p in profiles.items()}
    all_concepts = set().union(*picked.values())

    def total_count(concept: str) -> int:
        return sum(counts.get(concept, 0) for counts in picked.values())

    ordered = sorted(all_concepts, key=lambda c: (-total_count(c), c))
    common, different = [], []
    for concept in ordered:
        liked_by = [pid for pid, counts in picked.items() if concept in counts]
        item = {"name": concept, "category": CONCEPTS[concept][0], "liked_by": liked_by}
        (common if len(liked_by) == len(picked) else different).append(item)

    category_gaps = []
    for category in CATEGORIES:
        scores = {pid: p["categories"][category] for pid, p in profiles.items()}
        category_gaps.append({"category": category, "scores": scores, "gap": max(scores.values()) - min(scores.values())})
    category_gaps.sort(key=lambda g: -g["gap"])

    return {
        "match_rate": _mean_pairwise_jaccard([set(counts) for counts in picked.values()]),
        "common": common,
        "different": different,
        "category_gaps": category_gaps,
    }


def _mean_pairwise_jaccard(sets: list[set]) -> float:
    scores = [len(a & b) / len(a | b) if a | b else 0.0 for a, b in combinations(sets, 2)]
    return sum(scores) / len(scores)
