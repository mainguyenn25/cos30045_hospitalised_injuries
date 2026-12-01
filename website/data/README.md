# Chart data

Every CSV here is a KNIME CSV Writer output. Keep the file names and column names; the charts read them exactly.

Every branch starts the same way: Excel Reader (sheet `raw`) → Row Filter (`Cause of injury` = `Traffic`) → Missing Value (`Died_cases` = 0).

| File | Chart | KNIME after the common start | Columns |
|---|---|---|---|
| `by_year.csv` | hero numbers, trend | GroupBy `Calendar year`; Sum of the 4 measures | Calendar year, Count of cases, Died_cases, Hospitalisations, Bed days |
| `age_sex.csv` | pyramid, deaths dot plot | GroupBy `Age group`+`Sex` → Pivot (group `Age group`, pivot `Sex`, Sum) → drop intersex columns → drop `Missing` age row | Age group, Female+Count of cases, Female+Died_cases, Female+Bed days, Male+… |
| `road_user.csv` | bubble chart | GroupBy `Road user`; Sum of the 4 measures → Math Formula `Died %` | Road user, Count of cases, Died_cases, Hospitalisations, Bed days, Died % |
| `year_road_user.csv` | index lines | GroupBy `Calendar year`+`Road user`; Sum of Hospitalisations (no Pivot) | Calendar year, Road user, Hospitalisations |
| `year_age.csv` | age change bars | GroupBy `Calendar year`+`Age group`; Sum of Hospitalisations (no Pivot) | Calendar year, Age group, Hospitalisations |
| `road_user_age.csv` | deadliest heat grid | Row Filter (`Calendar year` ≤ 2019 and `Road user` matches `Car driver\|Motorcyclist\|Pedal cyclist\|Pedestrian`) → GroupBy `Age group`+`Road user`; Sum of `Count of cases`, `Died_cases` → Math Formula `Died %` = `$Died_cases$ / $Count of cases$ * 100` | Age group, Road user, Count of cases, Died_cases, Died % |
| `remoteness.csv` | remoteness bars | GroupBy `ABS remoteness area`; Sum of the 4 measures → Math Formula `Days per case` → Math Formula `Died %` | ABS remoteness area, Count of cases, Died_cases, Hospitalisations, Bed days, Days per case, Died % |
| `road_user_counterparty.csv` | "What they hit" | GroupBy `Road user`+`Counterparty` → Row Filter (car driver, motorcyclist, pedal cyclist, pedestrian) → Rule Engine (10 counterparties → 5 `What they hit` groups) → GroupBy → Joiner with per-road-user totals → Math Formula `Cases %`, `Deaths %` | Road user, What they hit, Count of cases, Died_cases, Sum(Count of cases), Sum(Died_cases), Cases %, Deaths % |

The 4 measures are `Count of cases`, `Died_cases`, `Hospitalisations` and `Bed days`. In CSV Writer, write the column header and leave out row IDs.

Checks: in `road_user_age.csv`, Pedestrian 75+ = 3,344 cases, 205 deaths (6.13%). Hospitalisations across `by_year.csv` add up to 410,884, and Died_cases to 2,129. In `age_sex.csv`, the 75+ row has Male+Count of cases = 12,967.

## Cyclist dashboard file

| File | Page | Made with | Columns |
|---|---|---|---|
| `cyclist_detail.csv` | Dashboard | **Stand-in:** `eda/build_cyclist_csv.py`. Replace with a KNIME export | Calendar year, Road user, Age group, Sex, ABS remoteness area, What they hit, Count of cases, Died_cases, Hospitalisations, Bed days |

KNIME steps to replace it: common start (Excel Reader `raw` → Row Filter Traffic → Missing Value `Died_cases` = 0) → Rule Engine `Road user` = `"Pedal cyclist"` if Pedal cyclist, else `"All others"` → Rule Engine `What they hit` (the same 10 → 5 mapping as `road_user_counterparty.csv`) → Rule Engine `Sex` (Male, Female, else `Missing`) → GroupBy the six key columns; Sum of the 4 measures → CSV Writer. Checks: Hospitalisations total 410,884; Pedal cyclist 2011 = 5,391, 2021 = 8,163; car or van = 21% of cyclist cases and 51% of cyclist deaths. Once the KNIME file matches, delete the script.

## State and First Nations files

These come from two more BITRE workbooks. Their `raw` sheets hold five tables side by side, so each KNIME branch reads one table with Excel Reader (Range by column and row; header row 2), then String to Number (`n.p.` → missing), Column Renamer and GroupBy (Sum). Blank cells are counts suppressed for privacy, not zeros.

| File | Page | Source columns | Columns |
|---|---|---|---|
| `state_road_user.csv` | States | state workbook, H–N; Rule Engine groups road users into Car, Motorcyclist, Cyclist, Pedestrian, Other (incl. suppressed) | calendar year, road user, state, hospitalisation, bed days excluding died |
| `state_age.csv` | States | state workbook, X–AD (`8-16` written as `08-16` for sorting) | calendar year, age group, state, hospitalisation, bed_days_ex_died |
| `state_counterparty.csv` | States | state workbook, AF–AL; Rule Engine → Car/van, Fixed object, No other vehicle, Other | calendar year, counterparty, state, hospitalisation, bed_days_ex_died |
| `fn_remoteness.csv` | Remote areas | First Nations workbook, Y–AE | Calendar year, First Nations status, ABS remoteness area, Hospitalisations, Bed days |
| `fn_road_user.csv` | Remote areas | First Nations workbook, I–O | Calendar year, First Nations status, Road user, Hospitalisations, Bed days |
| `fn_counterparty.csv` | Remote areas | First Nations workbook, AG–AM | Calendar year, First Nations status, Counterparty, Hospitalisations, Bed days |
| `fn_age.csv` | Remote areas | First Nations workbook, A–G | Calendar year, First Nations status, Age group, Hospitalisations, Bed days |

The States charts use 2018–2021 only, because NSW (2017) and Victoria (2012) changed how they count. Checks: `state_road_user.csv` totals 402,643 and 2011 NSW Car = 5,285; `fn_age.csv` 2011 First Nations rows add up to 1,167.
