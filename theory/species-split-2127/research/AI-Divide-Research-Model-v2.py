from pathlib import Path
import csv
import sys

# Annual entry and exit probabilities, then long-run scenario inputs.
SCENARIOS = {
    "near_parity": (0.075, 0.005, 0.40, 0.35, 0.90, 0.07, 0.03),
    "persistent_gap": (0.050, 0.012, 0.50, 0.40, 0.55, 0.30, 0.20),
    "widening_gap": (0.040, 0.018, 0.65, 0.45, 0.15, 0.55, 0.32),
}
FIELDS = ("cutoff_date scenario status users_pct nonusers_pct user_work_hours nonuser_work_hours "
          "work_gap_hours user_service_completion_pct nonuser_service_completion_pct service_gap_pp").split()

def rows():
    for name, (entry, exit_, task_share, effect, spillover, exclusive, channel_shortfall) in SCENARIOS.items():
        uptake = 0.327
        for year in range(2027, 2128):
            t = year - 2026
            uptake += entry * (1 - uptake) - exit_ * uptake
            buildout = 1 - 2 ** (-t / 25)
            work_user = 100 * (1 - task_share * effect * buildout)
            work_nonuser = 100 * (1 - task_share * effect * buildout * spillover)
            service_user = 0.85 + 0.05 * buildout
            service_nonuser = service_user - exclusive * buildout * channel_shortfall
            assert 0 <= uptake <= 1 and 0 <= service_nonuser <= service_user <= 1
            values = (100 * uptake, 100 * (1 - uptake), work_user, work_nonuser,
                      work_nonuser - work_user, 100 * service_user, 100 * service_nonuser,
                      100 * (service_user - service_nonuser))
            yield (f"{year}-01-31", name, "conditional_projection", *(f"{v:.4f}" for v in values))

def main(path):
    data = sorted(rows())
    dates = {r[0] for r in data}
    assert dates == {f"{y}-01-31" for y in range(2027, 2128)}
    assert len(data) == len({r[:2] for r in data}) == 303
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(FIELDS)
        writer.writerow(("2026-01-31", "", "historical_uptake_only", "32.7000", "", "", "", "", "", "", ""))
        writer.writerows(data)


# Bounds define a stress-test set, not a probability distribution.
WORK_RANGES = ((0.25, 0.70), (-0.20, 0.50), (0.10, 0.95))
SERVICE_RANGES = ((0.00, 0.65), (-0.10, 0.40))

def envelope_rows():
    from itertools import product

    for year in range(2027, 2128):
        for half_life in (15, 25, 50):
            buildout = 1 - 2 ** (-(year - 2026) / half_life)
            work = [100 * f * g * (1 - s) * buildout
                    for f, g, s in product(*WORK_RANGES)]
            service = [100 * q * d * buildout
                       for q, d in product(*SERVICE_RANGES)]
            yield (f"{year}-01-31", half_life, *(f"{x:.4f}" for x in
                   (min(work), max(work), min(service), max(service))))

def envelope(path):
    data = list(envelope_rows())
    assert len(data) == len({row[:2] for row in data}) == 303
    assert all(float(row[2]) < 0 < float(row[3]) and
               float(row[4]) < 0 < float(row[5]) for row in data)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(("cutoff_date", "buildout_half_life_years", "work_gap_lower_hours",
                         "work_gap_upper_hours", "service_gap_lower_pp", "service_gap_upper_pp"))
        writer.writerows(data)

if __name__ == "__main__":
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("AI-Divide-Research-Series.csv")
    main(output)
    envelope(output.with_name("AI-Divide-Sensitivity-Envelope.csv"))
