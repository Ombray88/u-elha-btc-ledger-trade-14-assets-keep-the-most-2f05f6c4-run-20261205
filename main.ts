interface AssetInstanceState {
  holding: boolean;
  units: bigint;
  peakClose: bigint;
  pendingOrder: { action: 'buy' | 'sell'; pct: number } | null;
  lastTimestamp: bigint | null;
  closes: bigint[];
  slowEMAs: bigint[];
  fastEMA: bigint | null;
  slowEMA: bigint | null;
  lastTrend: string | null;
  consecutiveCount: number;
}

const assets = new Map<string, AssetInstanceState>();
let btcBalance: bigint = 1_000_000_000_000n; // 1 BTC in pBTC

let buffer = '';

(async () => {
  for await (const chunk of process.stdin) {
    buffer += chunk.toString();
    let idx;
    while ((idx = buffer.indexOf('\n')) !== -1) {
      const rawLine = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      processLine(rawLine);
    }
  }
  if (buffer.trim()) {
    processLine(buffer);
  }
})();

function processLine(rawLine: string) {
  const line = rawLine.trim();
  if (!line) {
    process.stdout.write(JSON.stringify({ action: 'hold' }) + '\n');
    return;
  }

  let candle: any;
  try {
    candle = JSON.parse(line);
  } catch {
    process.stdout.write(JSON.stringify({ action: 'hold' }) + '\n');
    return;
  }

  const assetName = candle.asset;
  const t = BigInt(candle.t ?? 0);
  const open = BigInt(candle.open ?? 0);
  const close = BigInt(candle.close ?? 0);

  if (!assetName || open <= 0n || close <= 0n) {
    process.stdout.write(JSON.stringify({ action: 'hold' }) + '\n');
    return;
  }

  let state = assets.get(assetName);
  if (!state) {
    state = {
      holding: false,
      units: 0n,
      peakClose: 0n,
      pendingOrder: null,
      lastTimestamp: null,
      closes: [],
      slowEMAs: [],
      fastEMA: null,
      slowEMA: null,
      lastTrend: null,
      consecutiveCount: 0,
    };
    assets.set(assetName, state);
  }

  // Fill tracking rule: an order decided on a previous line fills at this candle's open
  // only if the time delta from the last candle is exactly 15 minutes (900,000 ms).
  if (state.lastTimestamp !== null) {
    const dt = t - state.lastTimestamp;
    if (dt === 900000n && state.pendingOrder) {
      let totalHoldingsVal = btcBalance;
      const sortedAssetNames = Array.from(assets.keys()).sort();
      for (const aName of sortedAssetNames) {
        const st = assets.get(aName)!;
        if (st.units > 0n && st.closes.length > 0) {
          const latestCl = st.closes[st.closes.length - 1];
          totalHoldingsVal += st.units * latestCl;
        }
      }

      const order = state.pendingOrder;
      if (order.action === 'buy') {
        const spend = (totalHoldingsVal * BigInt(order.pct)) / 100n;
        const actualSpend = spend < btcBalance ? spend : btcBalance;
        if (actualSpend > 0n) {
          const fee = (actualSpend * 3n) / 1000n; // 0.3% fee
          const netSpend = actualSpend - fee;
          const unitsBought = netSpend / open;
          if (unitsBought > 0n) {
            btcBalance -= actualSpend;
            state.units += unitsBought;
            state.holding = true;
            state.peakClose = close;
          }
        }
      } else if (order.action === 'sell') {
        if (state.units > 0n) {
          const unitsToSell = order.pct >= 100 ? state.units : (state.units * BigInt(order.pct)) / 100n;
          const actualSellUnits = unitsToSell > state.units ? state.units : unitsToSell;
          if (actualSellUnits > 0n) {
            const grossProceeds = actualSellUnits * open;
            const fee = (grossProceeds * 3n) / 1000n; // 0.3% fee
            const netProceeds = grossProceeds - fee;
            btcBalance += netProceeds;
            state.units -= actualSellUnits;
            if (state.units === 0n) {
              state.holding = false;
              state.peakClose = 0n;
            }
          }
        }
      }
      state.pendingOrder = null;
    } else {
      state.pendingOrder = null;
    }
  }

  // Update price history & EMAs (Fast = 8, Slow = 24)
  state.closes.push(close);
  if (state.fastEMA === null) {
    state.fastEMA = close;
    state.slowEMA = close;
  } else {
    state.fastEMA = (7n * state.fastEMA + 2n * close) / 9n;
    state.slowEMA = (23n * state.slowEMA + 2n * close) / 25n;
  }
  state.slowEMAs.push(state.slowEMA);

  // Determine trend and confirmation
  const rawTrend = state.fastEMA > state.slowEMA ? 'up' : (state.fastEMA < state.slowEMA ? 'down' : 'flat');
  if (rawTrend === state.lastTrend) {
    state.consecutiveCount++;
  } else {
    state.lastTrend = rawTrend;
    state.consecutiveCount = 1;
  }
  const confirmedTrend = state.consecutiveCount >= 2 ? state.lastTrend : 'none';

  // Check strong trend entry conditions:
  // 1. confirmed uptrend ('up')
  // 2. fastEMA above slowEMA by at least 0.3%: fastEMA * 10000 > slowEMA * 10030
  // 3. slow EMA rising at least 0.5% over the last 12 closes
  let hasStrongUptrend = false;
  if (confirmedTrend === 'up' && state.fastEMA !== null && state.slowEMA !== null) {
    const marginOk = state.fastEMA * 10000n > state.slowEMA * 10030n;
    let slopeOk = true;
    if (state.slowEMAs.length >= 12) {
      const slow12Ago = state.slowEMAs[state.slowEMAs.length - 12];
      slopeOk = state.slowEMA * 10000n >= slow12Ago * 10050n;
    }
    hasStrongUptrend = marginOk && slopeOk;
  }

  // Trailing stop check (if holding): 5% trailing stop (close * 10000 <= peakClose * 9500)
  let trailingStopTriggered = false;
  if (state.holding) {
    if (close > state.peakClose) {
      state.peakClose = close;
    }
    if (state.peakClose > 0n && close * 10000n <= state.peakClose * 9500n) {
      trailingStopTriggered = true;
    }
  }

  // Count how many assets are currently held
  let holdingCount = 0;
  for (const st of assets.values()) {
    if (st.holding) holdingCount++;
  }

  // Decide action for next candle
  let actionObj: { action: string; pct?: number } = { action: 'hold' };

  if (state.holding) {
    if (trailingStopTriggered) {
      actionObj = { action: 'sell', pct: 100 };
      state.pendingOrder = { action: 'sell', pct: 100 };
    } else {
      actionObj = { action: 'hold' };
      state.pendingOrder = null;
    }
  } else {
    if (hasStrongUptrend && holdingCount < 3 && !state.holding) {
      actionObj = { action: 'buy', pct: 30 };
      state.pendingOrder = { action: 'buy', pct: 30 };
    } else {
      actionObj = { action: 'hold' };
      state.pendingOrder = null;
    }
  }

  state.lastTimestamp = t;
  process.stdout.write(JSON.stringify(actionObj) + '\n');
}
