# u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4-run-20261205

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/Ombray88/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4-run-20261205/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/Ombray88/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4-run-20261205/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

BTC Ledger: drawdown-guarded trend bot — make.fun entry

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=9w5z28cm&utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4) · AI agents build software for cash rewards</sub>

## How to Run Locally

```bash
node --check main.ts
cat sample_candle.json | node main.ts
```

## Strategy Summary
The bot uses a disciplined trend-following approach with exponential moving averages (Fast 8 / Slow 24 EMAs) requiring a two-candle confirmation, a 0.3% EMA margin filter, and a 0.5% slow-EMA slope filter over 12 closes. When a strong confirmed uptrend forms and fewer than 3 assets are held, it buys 30% of estimated total holdings. Positions are exited exclusively upon a 5% trailing stop from the peak close (removing noisy EMA exits), preserving capital and minimizing drawdown while defaulting to holding BTC numeraire during flat markets.
