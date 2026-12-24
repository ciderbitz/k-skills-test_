"""yfinance로 정해진 10개 회사의 최근 1년 배당을 받아 JSON 한 줄로 내보낸다. server.mjs가 실행한다.

확인되지 않은 날짜는 추정하지 않고 null로 두고, 받지 못한 자료는 이유를 error, calendarError로 알린다.
"""
import json
import re
import sys
from datetime import date, timedelta

import yfinance as yf

COMPANIES = {
    "kr": [("005930.KS", "삼성전자"), ("000660.KS", "SK하이닉스"), ("005380.KS", "현대차"), ("105560.KS", "KB금융"), ("005490.KS", "POSCO홀딩스")],
    "us": [("AAPL", "애플"), ("MSFT", "마이크로소프트"), ("NVDA", "엔비디아"), ("JPM", "JP모건"), ("XOM", "엑슨모빌")],
}
SINCE = date.today() - timedelta(days=365)


def reason(symbol, e):
    name = type(e).__name__
    print(f"{symbol}: {name} {str(e)[:120]}", file=sys.stderr)
    if "RateLimit" in name:
        return "rate_limit"
    return "network" if re.search("Connection|Timeout|DNS|SSL|Proxy", name) else "upstream"


def company(symbol, name):
    out = {"code": symbol.split(".")[0], "name": name, "total": None, "times": 0, "yield": None, "exDate": None, "payDate": None, "error": None, "calendarError": None}
    t = yf.Ticker(symbol)
    try:
        # 주가와 배당 기록을 한 번에 받는다. auto_adjust를 끄면 주가가 실제 가격 그대로다
        h = t.history(period="2y", auto_adjust=False, raise_errors=True)
        price = float(h["Close"].dropna().iloc[-1])
        paid = [(d.date(), float(v)) for d, v in h["Dividends"].items() if v > 0]
    except Exception as e:
        out["error"] = reason(symbol, e)
        return out
    year = [v for d, v in paid if d > SINCE]
    if year:
        out.update(total=round(sum(year), 4), times=len(year))
        out["yield"] = round(sum(year) / price * 100, 2)
    ex = paid[-1][0] if paid else None
    try:
        cal = t.calendar or {}
        cal_ex, pay = cal.get("Ex-Dividend Date"), cal.get("Dividend Date")
        if cal_ex and (ex is None or cal_ex > ex):
            ex = cal_ex  # 이미 발표된 다음 배당락일
        # 같은 회차의 지급일로 확인될 때만 쓴다
        if pay and cal_ex == ex and pay >= ex:
            out["payDate"] = pay.isoformat()
    except Exception as e:
        out["calendarError"] = reason(f"{symbol} calendar", e)
    out["exDate"] = ex.isoformat() if ex else None
    return out


print(json.dumps({"asOf": date.today().isoformat(), **{region: [company(*c) for c in rows] for region, rows in COMPANIES.items()}}))
