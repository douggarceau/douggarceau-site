"""INV-007: could Park's Kamalia furnace (1797) run on natural draft once lit?

Park (Travels, 1799, pp. 283-285) describes a clay tower about 10 ft high and 3 ft across,
with 21 clay tubes at ground level; bellows were used only to start the fire, after which
the fire was regulated by opening and shutting the tubes, and tubes were withdrawn on the
second night to give more air.

This script estimates the chimney (stack-effect) draft such a tower produces when hot, and an
UPPER BOUND on the air it could draw through 21 open tubes, ignoring the resistance of the
charcoal bed. It converts that air into the charcoal it could burn (to carbon monoxide) and
compares it with the burn rate of a bellows-blown experimental bloomery (Marks et al. 2020:
about 50 lb of charcoal in about 2 hours). It also computes the draft of a cold stack, which
is zero, i.e. a predicted need for bellows (or a long warm-up) only at lighting.

Physics is done in SI internally; every reported figure is converted to US units.
Assumptions not given by Park (tube bore, gas temperature, discharge coefficient) are swept.
"""
import itertools, json, math
from pathlib import Path

G = 9.81
R_AIR = 287.05          # gas constant of air, SI units
P_ATM = 101325.0        # sea-level air pressure (SI)
FT = 0.3048
IN = 0.0254
LB = 0.45359237


def f_to_k(f):
    return (f - 32) * 5 / 9 + 273.15


def density(t_k):
    return P_ATM / (R_AIR * t_k)   # treat furnace gas as air-like (molar mass ~29 for CO/N2 mix)


height_ft = 10.0                       # Park
n_tubes = 21                           # Park: seven openings x three tubes
ambient_f = 90.0                       # assumed hot-season ambient
air_per_lb_c_to_co = (0.5 * 32 / 12) / 0.232   # lb air per lb carbon burned to CO (air 23.2% O2 by mass)
charcoal_carbon = 0.85                 # assumed carbon fraction of charcoal
ref_rate_lb_h = 50.0 / 2.0             # Marks et al. 2020 bellows smelts: ~50 lb charcoal in ~2 h

rows = []
for gas_f, bore_in, cd in itertools.product([1000, 1500, 2000], [1.0, 1.6, 2.0], [0.5, 0.6, 0.7]):
    rho_a = density(f_to_k(ambient_f))
    rho_g = density(f_to_k(gas_f))
    dp = G * height_ft * FT * (rho_a - rho_g)                  # draft pressure (SI)
    area = n_tubes * math.pi * (bore_in * IN / 2) ** 2           # tube area (SI)
    v = cd * math.sqrt(2 * dp / rho_a)                           # velocity through tubes (SI), no bed loss
    m_air = rho_a * area * v                                     # mass flow, SI units
    lb_air_h = m_air / LB * 3600
    lb_charcoal_h = lb_air_h / air_per_lb_c_to_co / charcoal_carbon
    rows.append(dict(gas_temp_F=gas_f, tube_bore_in=bore_in, discharge_coeff=cd,
                     draft_inches_water=round(dp / 249.089, 4),
                     air_lb_per_hour_upper_bound=round(lb_air_h, 1),
                     charcoal_lb_per_hour_upper_bound=round(lb_charcoal_h, 1),
                     ratio_to_bellows_reference=round(lb_charcoal_h / ref_rate_lb_h, 2)))

cold_dp = G * height_ft * FT * (density(f_to_k(ambient_f)) - density(f_to_k(ambient_f)))
ratios = sorted(r["ratio_to_bellows_reference"] for r in rows)
central = next(r for r in rows if r["gas_temp_F"] == 1500 and r["tube_bore_in"] == 1.6 and r["discharge_coeff"] == 0.6)

out = dict(
    investigation="INV-007",
    method=__doc__.strip().splitlines()[0],
    assumptions=dict(height_ft=height_ft, tubes=n_tubes, ambient_F=ambient_f,
                     charcoal_carbon_fraction=charcoal_carbon, combustion="carbon to carbon monoxide",
                     bellows_reference_charcoal_lb_per_hour=ref_rate_lb_h,
                     bed_resistance="ignored, so every flow is an upper bound"),
    cold_stack_draft_inches_water=cold_dp,
    central_case=central,
    ratio_range=[ratios[0], ratios[-1]],
    cases_at_or_above_reference=sum(r >= 1 for r in ratios),
    cases_total=len(ratios),
    rows=rows,
)
dest = Path(__file__).resolve().parents[1] / "data" / "park_furnace_draft.json"
dest.write_text(json.dumps(out, indent=1))
print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))
