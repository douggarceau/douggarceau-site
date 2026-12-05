# Ghost Wealth: Autonomous Investing Oracle
Independent research project — Doug Garceau AI Labs. No MIT affiliation.

## Research questions
1. Can AI autonomously construct and operate a financial discovery pipeline?
2. Can its prospectively published selections outperform a size/liquidity-matched benchmark after realistic costs?
3. Does accelerating attention add predictive value beyond verified catalysts alone?

## Initial protocol v0.1 (provisional)
US-listed common stocks, $50m–$2bn market capitalization, exclude OTC. Require verified identity, timestamped primary evidence, liquidity and price coverage before selection. Publish up to five candidates before each trading session; abstain when evidence is inadequate. No real orders.

## Architecture
Collectors: SEC 8-K, federal contracts, FDA, clinical trials, issuer releases, licensed news and attention feeds. Normalize, deduplicate, resolve issuer identity, validate dates, enrich with point-in-time prices, capitalization, liquidity and corporate actions. AI evaluates materiality, credibility, risks and attention acceleration. Store prospective selections, model version, prompt version, source evidence, coverage and failures. Never treat an unreviewed lead as a selection.

## Evaluation
Primary endpoint: five-trading-day net excess total return versus Russell 2000 total return; secondary endpoints 1, 30 and 90 days. Also compare matched size/liquidity controls, catalyst-only baseline and simple momentum baseline. Freeze protocol before collecting confirmatory observations. Record entry at first eligible executable quote after publication, exit at prespecified horizon, costs, delistings and corporate actions. Report missing observations, abstentions, turnover, hit rate, mean/median excess returns and uncertainty using date-clustered or block resampling. Report portfolio drawdown only from a defined capital allocation and marked-to-market equity series. Avoid repeated significance testing and retrospective tuning; separate exploratory and confirmatory samples. Never claim an edge from a handful of observations.

## Operational controls
No fabricated quotes or results. No secrets in source. Respect source terms, rate limits and data redistribution rights. Append-only publication by convention with Git history; not cryptographically immutable. Record outages and coverage. No brokerage access. Human approval required for new paid services and credential connections.

## Current limitations
Collectors committed but live API tests pending. Market data, attention feeds, automated ranking and outcome evaluation are not operational. Website is a research interface, not an established predictive system.
