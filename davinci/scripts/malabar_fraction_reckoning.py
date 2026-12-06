"""INV-003: what does the South Indian (Tamil/Malayalam) fraction system imply for hand reckoning?

Ma Huan (1433) says the people of Calicut calculated with two hands, two feet and twenty digits,
without a calculating board; Barbosa (c. 1516, Stanley transl. 1866 p. 145) says the Chetty
accountants made out all their accounts on their fingers. Neither describes the procedure.

This script does three things, all with exact rational arithmetic:

1. Structure test. It takes the common Tamil fractions (values as tabulated in the Wikipedia
   article "Tamil numerals"; mā = 1/20, kāṇi = 1/80, muntiri = 1/320 also confirmed for Malayalam
   in Unicode L2/13-076, and mākāṇi = 1/20 + 1/80 in Selvakumar 2016 p. 29) and checks whether every
   one is a whole number of muntiri (1/320) and decomposes into a mixed-radix triple
   (mā 0-19, kāṇi 0-3, muntiri 0-3), i.e. one whole = 20 mā, 1 mā = 4 kāṇi, 1 kāṇi = 4 muntiri.
   It also checks that compound names agree with their decomposition (e.g. mummā-mukkāṇi = 3 mā + 3 kāṇi).

2. Table size. A table-based method needs memorised products n x fraction. It counts how many
   distinct entries such tables need and whether any product leaves the 1/320 grid.

3. Working-memory simulation of a reconstructed procedure. Problem: quantity Q (1-999 whole items)
   times a price P = W + F (W whole units 0-99, F a multiple of 1/320). Procedure: the distributive
   'whole times whole, then whole times fraction' method seen in Tamil inscriptions (Selvakumar 2016
   pp. 33-35), done digit by digit with one-digit tables, adding each partial product into a running
   total held in mixed radix (whole-number decimal digits, then mā, kāṇi, muntiri). At every step it
   counts how many non-empty places of the running total must be held in the head, under four
   'body register' models:
     none     - nothing held on the body;
     dec99    - Kerala fold-finger count (right hand units, left hand tens): two lowest whole digits;
     ma20     - all twenty digits used as a 0-19 tally of mā (the one place in this arithmetic whose
                range is exactly twenty);
     dec99+ma - hands hold whole units and tens, and a separate 0-19 mā count is also kept on the body
                (would need the feet: the reading suggested by Ma Huan's wording).
   This tests how much each reading would lighten the load. It is a model, not a recovered method.

All quantities are counts; no physical units are involved.
"""
import json, random
from fractions import Fraction as Fr
from pathlib import Path

COMMON = {  # name: value (Wikipedia 'Tamil numerals', common fractions table)
    "muntiri": Fr(1, 320), "araikkāṇi": Fr(1, 160), "kāṇi": Fr(1, 80), "araimā": Fr(1, 40),
    "mukkāṇi": Fr(3, 80), "mā": Fr(1, 20), "irumā": Fr(1, 10), "mummā": Fr(3, 20), "nāṅkumā": Fr(1, 5),
    "kālvīsam": Fr(1, 64), "araivīsam": Fr(1, 32), "mukkālvīsam": Fr(3, 64), "vīsam/mākāṇi": Fr(1, 16),
    "araikkāl": Fr(1, 8), "mūvīsam/mummā-mukkāṇi": Fr(3, 16), "kāl": Fr(1, 4), "arai": Fr(1, 2),
    "mukkāl": Fr(3, 4),
}
# compound names whose literal meaning can be checked: name -> (mā, kāṇi, muntiri) implied by the words
NAME_CHECK = {
    "mukkāṇi": (0, 3, 0), "irumā": (2, 0, 0), "mummā": (3, 0, 0), "nāṅkumā": (4, 0, 0),
    "araimā": (0, 2, 0), "araikkāṇi": (0, 0, 2), "vīsam/mākāṇi": (1, 1, 0),
    "mūvīsam/mummā-mukkāṇi": (3, 3, 0),
}


def triple(x):
    """Decompose a fraction 0 <= x < 1 into (mā, kāṇi, muntiri) if it lies on the 1/320 grid."""
    n = x * 320
    if n.denominator != 1:
        return None
    n = int(n)
    return n // 16, (n % 16) // 4, n % 4


def structure():
    rows, ok = [], True
    for name, v in COMMON.items():
        t = triple(v)
        rows.append(dict(name=name, value=str(v), in_muntiri=int(v * 320), ma_kani_muntiri=t))
        ok &= t is not None
    name_ok = {k: triple(COMMON[k]) == v for k, v in NAME_CHECK.items()}
    return dict(all_on_1_320_grid=ok, rows=rows, compound_names_match=name_ok,
                all_compound_names_match=all(name_ok.values()))


def tables():
    entries, carries, off_grid = 0, 0, 0
    for n in range(1, 10):
        for v in COMMON.values():
            p = n * v
            entries += 1
            carries += p >= 1
            off_grid += (p * 320).denominator != 1
    # division by small whole numbers: does the result stay on the 1/320 grid, or the kīḻ grid (1/102400)?
    div = {}
    for d in range(2, 11):
        on, onk = 0, 0
        for k in range(1, 320):
            q = Fr(k, 320) / d
            on += (q * 320).denominator == 1
            onk += (q * 102400).denominator == 1
        div[d] = dict(exact_on_1_320=on, exact_on_kil_grid=onk, of=319)
    return dict(product_entries_n1_9=entries, entries_with_carry_into_wholes=carries,
                entries_off_grid=off_grid, division_by_d=div)


def places(total_muntiri):
    """Non-empty places of a running total held as integer muntiri: whole decimal digits + mā, kāṇi, muntiri."""
    whole, rem = divmod(total_muntiri, 320)
    ma, rem = divmod(rem, 16)
    kani, mun = divmod(rem, 4)
    digits = [int(c) for c in str(whole)] if whole else []
    return digits, ma, kani, mun


def load(total_muntiri, model):
    digits, ma, kani, mun = places(total_muntiri)
    nd = len(digits)
    whole_held = [d for i, d in enumerate(digits) if not (model in ("dec99", "dec99+ma") and i >= nd - 2)]
    held = sum(1 for d in whole_held if d)  # zero places need no remembering
    held += (1 if ma else 0) if model not in ("ma20", "dec99+ma") else 0
    held += (1 if kani else 0) + (1 if mun else 0)
    return held


def simulate(n=20000, seed=1433):
    rng = random.Random(seed)
    models = ["none", "dec99", "ma20", "dec99+ma"]
    peaks = {m: [] for m in models}
    for _ in range(n):
        Q = rng.randint(1, 999)
        W = rng.randint(0, 99)
        F = rng.randint(0, 319)  # fraction part in muntiri
        q_digits = [(int(c), 10 ** i) for i, c in enumerate(reversed(str(Q)))]
        w_digits = [(int(c), 10 ** i) for i, c in enumerate(reversed(str(W)))]
        f_parts = [(F // 16) * 16, ((F % 16) // 4) * 4, F % 4]  # mā, kāṇi, muntiri parts, in muntiri
        steps = []
        for qd, qp in q_digits:
            for wd, wp in w_digits:
                steps.append(qd * qp * wd * wp * 320)
            for fp in f_parts:
                steps.append(qd * qp * fp)
        total, pk = 0, {m: 0 for m in models}
        for s in steps:
            total += s
            for m in models:
                pk[m] = max(pk[m], load(total, m))
        assert total == Q * (W * 320 + F)
        for m in models:
            peaks[m].append(pk[m])
    out = {}
    for m in models:
        xs = sorted(peaks[m])
        out[m] = dict(mean_peak=round(sum(xs) / n, 2), median_peak=xs[n // 2], max_peak=xs[-1],
                      share_peak_le_3=round(sum(x <= 3 for x in xs) / n, 3),
                      share_peak_le_4=round(sum(x <= 4 for x in xs) / n, 3))
    return dict(problems=n, seed=seed, quantity_range="1-999", price_whole_range="0-99",
                price_fraction="uniform 0-319 muntiri", models=out)


if __name__ == "__main__":
    res = dict(investigation="INV-003", script="davinci/scripts/malabar_fraction_reckoning.py",
               structure=structure(), tables=tables(), simulation=simulate())
    out = Path(__file__).resolve().parents[1] / "data" / "malabar_fraction_reckoning.json"
    out.write_text(json.dumps(res, indent=1, ensure_ascii=False))
    s = res["structure"]
    print("all on 1/320 grid:", s["all_on_1_320_grid"], "| compound names match:", s["all_compound_names_match"])
    for r in s["rows"]:
        print(f"  {r['name']:24s} {r['value']:>6s} = {r['in_muntiri']:3d}/320 -> (mā,kāṇi,muntiri) {r['ma_kani_muntiri']}")
    print("tables:", json.dumps({k: v for k, v in res["tables"].items() if k != "division_by_d"}))
    for d, v in res["tables"]["division_by_d"].items():
        print("  divide by", d, v)
    print(json.dumps(res["simulation"], indent=1))
