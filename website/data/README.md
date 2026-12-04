# Dashboard data

The dashboard currently uses the two CSV files listed below. Keep their file
names and column headers unchanged; `website/js/dashboard.js` reads them
directly.

| File | Used for | Columns |
|---|---|---|
| `cyclist_detail.csv` | Trend, what-they-hit, age/sex, and remoteness charts; dashboard KPIs | `Calendar year`, `ABS remoteness area`, `Age group`, `Sex`, `Road user`, `What they hit`, `Count of cases`, `Died_cases`, `Hospitalisations`, `Bed days` |
| `state_road_user.csv` | State comparison in the Where chart | `calendar year`, `road user`, `state`, `hospitalisation`, `bed days excluding died` |

## `cyclist_detail.csv`

This KNIME output is made from the BITRE Hospitalisation Injury Publication
workbook. The workflow reads the `raw` sheet, keeps traffic injuries, fills
missing `Died_cases` with zero, groups counterparties into the five `What they
hit` categories, groups road users as `Pedal cyclist` or `All others`, and
groups the measures by year, remoteness area, age group, sex, road user, and
what they hit.

The four measures are case count, deaths, hospitalisations, and bed days. The
dashboard uses `Hospitalisations` for the yearly trend and headline
hospitalised counts. Other views use `Count of cases` and `Died_cases` as
appropriate.

Checks: total hospitalisations are 410,884; cyclist hospitalisations are 5,391
in 2011 and 8,163 in 2021. Among cyclists, cars and vans account for 21% of
cases and 51% of deaths.

## `state_road_user.csv`

This KNIME output comes from the BITRE state workbook. The source workbook's
`raw` sheet contains several tables; this file is built from the state by road
user table. Road users are grouped as Car, Motorcyclist, Cyclist, Pedestrian,
and Other. Values such as `n.p.` are treated as missing, so blank counts in
the CSV are suppressed values and should not be interpreted as measured
zeros.

The Where chart aggregates state hospitalisations for 2018–2021 and compares
each state's cyclist share with the national share for the same period. This
state data is fixed and is not affected by the dashboard filters. The period
starts in 2018 because NSW (2017) and Victoria (2012) changed how they count.

Check: the 2011 NSW Car hospitalisation count is 5,285.
