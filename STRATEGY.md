# BTC Ledger Trading Strategy

## Core Philosophy: BTC as Numeraire & Safety First
In the BTC Ledger competition, holding BTC is the default and baseline numeraire. Holding BTC scores `1.0` with zero drawdown, whereas churn or premature exits incur unnecessary 0.3% trading fees and drawdown penalties (`1 - worst drawdown`). Capital is deployed only on high-conviction, robust trends.

## 1. Trend Rule & Confirmation
- **Indicator**: Exponential Moving Averages (EMAs) computed using exact integer arithmetic (BigInt) across candle closes.
  - **Fast EMA**: Period 8 ($\alpha = 2/9$).
  - **Slow EMA**: Period 24 ($\alpha = 2/25$).
- **Confirmation & Filters**: To eliminate churn and noise-driven exits, entry requires:
  1. **Confirmed Uptrend**: Fast EMA above Slow EMA for 2 consecutive closes.
  2. **EMA Margin**: Fast EMA must exceed Slow EMA by at least 0.3% (`fastEMA * 10000 > slowEMA * 10030`).
  3. **Slow EMA Slope**: Slow EMA must be rising by at least 0.5% over the last 12 closes (`slowEMA * 10000 >= slowEMA_12_closes_ago * 10050`).

## 2. Entry Size & Fill Tracking
- **Entry Size**: When flat and all strong trend criteria are met (and active positions $< 3$), the bot buys `30%` of total estimated holdings ($E$).
- **Fill-Tracking Rule**: An order decided on a candle line fills at the next candle's open, provided the time delta between consecutive candles for that asset is exactly 15 minutes (900,000 ms). If there is a data gap or rejection, pending orders are cleared.

## 3. Exit Rule: Trailing Stop Only (No EMA Exit)
- **Removal of EMA Exit**: The previous strategy exited on EMA downtrends, which frequently sold real uptrends on ordinary 15-minute noise and caused excessive fee churn. The EMA exit has been completely removed.
- **Trailing Stop**: When holding an asset, the bot tracks the peak close (`peakClose`) since entry. Positions are exited (100% sell) **only** when the close falls `5%` or more below the peak close (`close * 10000 <= peakClose * 9500`). This protects the drawdown component of the scoring formula (`Score = final BTC × (1 − worst drawdown)`).

## 4. Risk Controls & Constraints
- Maximum of 3 concurrent positions (one per asset).
- Never buys an asset already held; never sells an asset not held.
- Ignores high/low ratio wicks and zero-volume fields.
- Fully deterministic execution with zero floating-point arithmetic on prices or balances, zero external imports, and clean stdin/stdout streaming.
