"""Builds website/data/cyclist_detail.csv for the cyclist dashboard.

shortcut: stand-in for a KNIME export, so the dashboard could be built first. Replace it with the
KNIME CSV Writer output (same file name and columns; steps in website/data/README.md), then delete this script.
Run from anywhere:  python3 eda/build_cyclist_csv.py   (needs only openpyxl)"""
import csv
from collections import defaultdict
from pathlib import Path
import openpyxl

ROOT = Path(__file__).parent.parent
SRC = ROOT / "source-data" / "hospitalisation_injury_publication_sep2023.xlsx"
OUT = ROOT / "website" / "data" / "cyclist_detail.csv"

# Same 10 -> 5 grouping as road_user_counterparty.csv (KNIME Rule Engine)
HIT = {
    "Car, pick-up truck or van": "Car or van",
    "Heavy transport vehicle or bus": "Truck, bus or train",
    "Train": "Truck, bus or train",
    "Fixed or stationary object": "Fixed object",
    "Non-collision transport accident": "Nothing (solo)",
}
KEYS = ("Calendar year", "Road user", "Age group", "Sex", "ABS remoteness area", "What they hit")
MEASURES = ("Count of cases", "Died_cases", "Hospitalisations", "Bed days")

ws = openpyxl.load_workbook(SRC, read_only=True)["raw"]
rows = ws.iter_rows(values_only=True)
hdr = next(rows)
sums = defaultdict(lambda: [0] * len(MEASURES))
for r in rows:
    d = dict(zip(hdr, r))
    if d["Cause of injury"] != "Traffic":
        continue
    d["Road user"] = "Pedal cyclist" if d["Road user"] == "Pedal cyclist" else "All others"
    d["What they hit"] = HIT.get(d["Counterparty"], "Other")
    if d["Sex"] not in ("Male", "Female"):
        d["Sex"] = "Missing"
    acc = sums[tuple(d[k] for k in KEYS)]
    for i, m in enumerate(MEASURES):
        acc[i] += d[m] or 0  # blank Died_cases means none (KNIME: Missing Value -> 0)

with OUT.open("w", newline="") as f:
    w = csv.writer(f, quoting=csv.QUOTE_NONNUMERIC)
    w.writerow(KEYS + MEASURES)
    for k in sorted(sums):
        w.writerow(k + tuple(sums[k]))

# Self-check against figures already published from the KNIME files
tot = defaultdict(int)
for k, v in sums.items():
    tot["all_h"] += v[2]
    tot["all_d"] += v[1]
    if k[1] == "Pedal cyclist":
        tot[f"h{k[0]}"] += v[2]
        tot["cy_cases"] += v[0]
        tot["cy_died"] += v[1]
        if k[5] == "Car or van":
            tot["car_cases"] += v[0]
            tot["car_died"] += v[1]
assert tot["all_h"] == 410884 and tot["all_d"] == 2129, (tot["all_h"], tot["all_d"])
assert (tot["h2011"], tot["h2021"]) == (5391, 8163), (tot["h2011"], tot["h2021"])
assert round(100 * tot["car_cases"] / tot["cy_cases"]) == 21 and round(100 * tot["car_died"] / tot["cy_died"]) == 51
print(f"wrote {OUT.relative_to(ROOT)}: {len(sums)} rows, checks passed")
