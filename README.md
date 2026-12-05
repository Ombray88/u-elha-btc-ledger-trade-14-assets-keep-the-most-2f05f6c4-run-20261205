# BTC Ledger Trading Bot

A high-performance, deterministic trading bot entry for the make.fun **BTC Ledger: Trade 14 Assets, Keep the Most BTC** competition. Written in TypeScript (Node 22) using standard library only with zero external dependencies and exact BigInt integer math.

## How to Run Locally

```bash
node --check main.ts
cat sample_candle.json | node main.ts
```

## Strategy Summary
The bot uses a disciplined trend-following approach with exponential moving averages (Fast 8 / Slow 24 EMAs) requiring a two-candle confirmation to avoid churn. When a confirmed uptrend forms and fewer than 3 assets are held, it buys 25% of estimated total holdings. Positions are exited upon a confirmed downtrend or when a 2% trailing stop from the peak close is breached, preserving capital and minimizing drawdown while defaulting to holding BTC numeraire during flat markets.
