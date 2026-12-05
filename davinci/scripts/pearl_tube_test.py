"""INV-004: could the tin breathing tube of Song Yingxing's pearl divers (Tiangong Kaiwu, 1637) have worked?

Two independent physical tests of the usual reading (a pipe from the diver's face to the air above the water):
  1. Pressure: to inhale through a pipe open at the surface, the chest must expand against the water
     pressure at the diver's depth. Compare that pressure with the largest suction human breathing
     muscles can produce (maximal inspiratory pressure, MIP).
  2. Dead space: air in the pipe is breathed back and forth. If the pipe holds more air than one
     breath moves, no fresh air reaches the lungs at all.
Also: 3. the oxygen held in a short sealed tin tube (if it never reached the surface).

Assumptions are stated as ranges and the conclusion is checked at the generous end of every range.
Unit lengths: Ming chi taken as 0.30-0.34 m; Song chi 0.30-0.32 m; 1 zhang = 10 chi.
MIP: healthy adults commonly 80-150 cmH2O (generous upper bound used: 150); comfortable sustained
breathing tolerates only a small fraction of MIP. These physiological values are textbook ranges,
not verified against a source in the session that wrote this script.
Writes davinci/data/pearl_tube_test.json.
"""
import json, math
from pathlib import Path

RHO, G = 1025.0, 9.81           # sea water kg/m3, m/s2
CMH2O = 98.0665                 # Pa per cmH2O
MIP_HI = 150.0                  # generous upper bound, cmH2O
TIDAL_L, VITAL_L = 0.5, 5.0     # resting breath and generous vital capacity, litres
O2_BREATHHOLD_L = 1.5           # rough usable O2 in lungs+blood at start of a breath-hold (order of magnitude)

def pressure_cmh2o(depth_m):
    return RHO * G * depth_m / CMH2O

def max_snorkel_depth(mip):
    return mip * CMH2O / (RHO * G)

def pipe_volume_l(length_m, bore_m):
    return math.pi * (bore_m / 2) ** 2 * length_m * 1000

cases = {
    "Song Yingxing 1637, 400 chi (short chi)": 400 * 0.30,
    "Song Yingxing 1637, 500 chi (long chi)": 500 * 0.34,
    "Zhou Qufei 1178, pool under 10 zhang (upper bound)": 100 * 0.32,
    "typical breath-hold pearl diving, 10 m": 10.0,
    "shallow shoal, 2 m": 2.0,
}
rows = []
for name, d in cases.items():
    p = pressure_cmh2o(d)
    rows.append(dict(
        case=name, depth_m=round(d, 1), water_pressure_cmH2O=round(p),
        times_generous_MIP=round(p / MIP_HI, 1),
        pipe_air_litres_1cm_bore=round(pipe_volume_l(d, 0.01), 2),
        pipe_air_litres_2cm_bore=round(pipe_volume_l(d, 0.02), 2),
        snorkel_breathing_possible=p <= MIP_HI and pipe_volume_l(d, 0.01) < TIDAL_L,
    ))

# sealed short tube: 1 m long, 3 cm bore, filled with surface air, carried down
sealed_l = pipe_volume_l(1.0, 0.03)
sealed_o2 = 0.21 * sealed_l
out = dict(
    investigation="INV-004",
    assumptions=dict(sea_water_density=RHO, g=G, generous_MIP_cmH2O=MIP_HI, tidal_volume_l=TIDAL_L,
                     vital_capacity_l=VITAL_L, ming_chi_m="0.30-0.34", song_chi_m="0.30-0.32"),
    max_depth_any_snorkel_m=round(max_snorkel_depth(MIP_HI), 2),
    note_max_depth="Even a single maximal gasp is impossible below this depth; sustained breathing fails far shallower.",
    cases=rows,
    sealed_tube=dict(length_m=1.0, bore_m=0.03, air_l=round(sealed_l, 2), oxygen_l=round(sealed_o2, 3),
                     share_of_breathhold_oxygen=round(sealed_o2 / O2_BREATHHOLD_L, 3)),
    conclusion=("A pipe to the surface cannot supply air at any depth the texts give: at 120-170 m the water "
                "pressure is about 80-115 times the strongest human inhalation and the pipe would hold "
                "tens of litres of stale air; even at Zhou Qufei's upper bound of about 32 m it is about 21 "
                "times too much. The limit for any snorkel is about 1.5 m. A short sealed tin tube (1 m, 3 cm bore) holds "
                "about a tenth of a breath-hold's oxygen at best, and at depth its surface-pressure air sits below "
                "lung pressure, so it would fill with exhaled gas rather than give fresh air."),
)
dest = Path(__file__).resolve().parents[1] / "data" / "pearl_tube_test.json"
dest.write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(json.dumps(out, indent=1, ensure_ascii=False))
