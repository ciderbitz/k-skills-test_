"""yfinance로 최근 30일 종가를 받아 JSON 한 줄로 내보낸다. server.mjs가 실행한다."""
import json
import sys
from datetime import date, timedelta

import yfinance as yf

TICKERS = ["005930.KS", "NVDA", "AAPL", "TSLA", "GC=F", "CL=F", "KRW=X", "BTC-USD"]


def main():
    start = date.today() - timedelta(days=30)
    # threads=False: 동시에 받으면 yfinance 캐시 DB가 잠겨 일부가 빠진다
    # auto_adjust=False: 배당을 반영해 고친 값이 아니라 실제 종가를 쓴다
    df = yf.download(TICKERS, start=start.isoformat(), interval="1d", auto_adjust=False, progress=False, threads=False, group_by="ticker")
    out = {}
    for t in TICKERS:
        try:
            close = df[t]["Close"].dropna()
        except KeyError:
            continue
        points = [{"date": d.strftime("%Y-%m-%d"), "close": round(float(v), 4)} for d, v in close.items()]
        if len(points) > 1:
            out[t] = points
    if not out:
        sys.exit("no data")
    print(json.dumps(out))


main()
