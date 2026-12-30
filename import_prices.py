"""Import one Korean Consumer Agency CSV snapshot locally, without API requests."""
import csv
import hashlib
import json
import sys
from collections import Counter
from datetime import date
from pathlib import Path

SOURCE = "https://www.data.go.kr/data/15083256/fileData.do"
# Exact CSV names and verified retail pack sizes. Never infer a count from weight.
PACKS = {
    "pie": ("오리온 초코파이(18개입)", 18, "개"),
    "mix": ("맥심 모카골드 마일드(200개입)", 200, "스틱"),
    "drink": ("포카리스웨트(620ml)", 1, "병"),
    "noodle": ("신라면(5개입)", 5, "봉"),
    "pod": ("스타벅스 네스프레소 하우스 블렌드(57g)", 10, "캡슐"),
    "stick": ("농심 새우깡(90g)", 1, "봉"),
    "water": ("삼다수(500ml*20개)", 20, "병"),
}


def read_prices(path):
    names = {pack[0] for pack in PACKS.values()}
    counts, sums = Counter(), Counter()
    latest = None
    with path.open(encoding="cp949", newline="") as f:
        for row in csv.DictReader(f):
            day = date.fromisoformat(row["조사일"])
            if latest is None or day > latest:
                latest = day
                counts.clear()
                sums.clear()
            name = row["상품명"].strip()
            if day == latest and name in names:
                price = int(row["판매가격"].replace(",", ""))
                if price > 0:
                    sums[name] += price
                    counts[name] += 1
    if not counts:
        raise ValueError("최신 조사일에 일치하는 상품이 없습니다.")
    return latest.isoformat(), counts, sums


def apply_prices(data, path):
    day, counts, sums = read_prices(path)
    data["priceDate"] = day
    data["priceSource"] = {"url": SOURCE, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
    for item in data["items"]:
        item.pop("source", None)
        item.pop("shop", None)
        item.pop("survey", None)
        item["price"] = 0
        pack = PACKS.get(item["id"])
        if pack is None:
            continue
        name, qty, unit = pack
        if (item["qty"], item["unit"]) != (qty, unit):
            raise ValueError(f"{name} 포장 수량과 단위를 확인하세요.")
        n = counts[name]
        if n:
            item["price"] = (sums[name] + n // 2) // n
            item["survey"] = {"name": name, "count": n, "sum": sums[name]}
    return data


if __name__ == "__main__":
    target = Path(__file__).with_name("data.json")
    data = apply_prices(json.loads(target.read_text(encoding="utf-8")), Path(sys.argv[1]))
    tmp = target.with_suffix(".prices.tmp")
    with tmp.open("x", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    tmp.replace(target)
