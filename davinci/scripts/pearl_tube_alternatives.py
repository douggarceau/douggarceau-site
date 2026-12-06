"""INV-004, session 2: independent re-check of the tin-tube physics in US units, and tests of
functions OTHER than supplying surface air. Keeps the earlier result (pearl_tube_test.py) separate.

1. Independent re-check: sea water weighs about 64 lb per cubic foot, so pressure rises about
   0.444 psi per foot. A generous maximal inhalation suction is taken as 150 cm of water
   (about 59 inches of water, 2.13 psi; same textbook assumption as the first script, unsourced).
   The deepest depth at which ANY pipe to the surface could be breathed through is then
   2.13 / 0.444 = about 4.8 ft. This is computed from scratch in US units and compared with
   the earlier script's SI result.
2. Depth comparison: every depth in the sources read, converted to feet:
   Song Yingxing 1637 (400-500 chi; Ming chi 0.98-1.12 ft), Zhou Qufei 1178 (under 10 zhang;
   Song chi 0.98-1.05 ft), Marco Polo on the Gulf of Mannar (4-12 fathoms, Yule transl. p. 332),
   Yule's note (4-10 fathoms, never over 13, p. 337).
3. Air reservoir reading: if the curved tube held trapped surface air that the diver breathed
   'within it' (the Chinese says the open end covers mouth and nose so he can breathe inside it),
   how much extra oxygen would it add? Boyle's law squeezes the trapped air as he descends;
   the oxygen it carries is fixed by its surface volume. Compared with a stated range of lung
   volume at the start of a dive (assumed 1.6-2.1 gallons, i.e. a large adult breath; unsourced).
4. Textual reading: if the depth were 40-50 chi instead of 400-500 (one numeral different),
   would it agree with the other sources? Reported, not asserted.
No human experiment is proposed or implied.
"""
import json, math
from pathlib import Path

LB_FT3 = 64.0
PSI_PER_FT = LB_FT3 / 144.0
MIP_PSI = 150 * 0.0142233  # 150 cm of water in psi
snorkel_limit_ft = MIP_PSI / PSI_PER_FT

prev = json.loads((Path(__file__).resolve().parents[1] / "data" / "pearl_tube_test.json").read_text())
prev_limit_ft = prev["max_depth_any_snorkel_m"] / 0.3048

FATHOM = 6.0
depths = {
    "Song Yingxing 1637, 400-500 chi": (400 * 0.98, 500 * 1.12),
    "Song Yingxing if read as 40-50 chi": (40 * 0.98, 50 * 1.12),
    "Zhou Qufei 1178, pool under 10 zhang": (0, 100 * 1.05),
    "Marco Polo, Gulf of Mannar dives, 4-12 fathoms": (4 * FATHOM, 12 * FATHOM),
    "Yule note: usual 4-10 fathoms, never over 13": (4 * FATHOM, 13 * FATHOM),
}
rows = []
for k, (lo, hi) in depths.items():
    rows.append(dict(source=k, feet_low=round(lo), feet_high=round(hi),
                     times_snorkel_limit_high=round(hi / snorkel_limit_ft, 1),
                     pressure_psi_high=round(hi * PSI_PER_FT, 1)))

# air reservoir: tube lengths 1-3 ft, bore 1-2 inches
res = []
for L_ft in (1, 2, 3):
    for bore_in in (1.0, 1.5, 2.0):
        vol_gal = math.pi * (bore_in / 2) ** 2 * (L_ft * 12) / 231.0
        res.append(dict(length_ft=L_ft, bore_in=bore_in, air_gallons_at_surface=round(vol_gal, 3),
                        share_of_lung_air_low=round(vol_gal / 2.1, 3), share_of_lung_air_high=round(vol_gal / 1.6, 3),
                        squeezed_volume_at_60ft_gallons=round(vol_gal / (1 + 60 / 33.0), 3)))
best = max(r["share_of_lung_air_high"] for r in res)
out = dict(investigation="INV-004", session=2,
           recheck=dict(snorkel_limit_ft_us_units=round(snorkel_limit_ft, 2),
                        earlier_script_limit_ft=round(prev_limit_ft, 2),
                        agree_within_5_percent=abs(snorkel_limit_ft - prev_limit_ft) / prev_limit_ft < 0.05),
           depths=rows, reservoir=res,
           reservoir_max_share_of_lung_air=best,
           notes=["Reservoir oxygen share equals air share, since both start as surface air.",
                  "Squeezed volume shows the trapped air shrinking to about a third at 60 ft (Boyle's law, 33 ft of sea water per atmosphere)."])
dest = Path(__file__).resolve().parents[1] / "data" / "pearl_tube_alternatives.json"
dest.write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
