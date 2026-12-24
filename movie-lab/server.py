"""크리스마스 영화관 로컬 서버. 실행: python server.py  (추가 설치 없음)
API 키는 .env에서만 읽고, 응답·화면·로그에 내보내지 않는다."""
import html, http.cookiejar, json, os, re, sys, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", 8770))
KST = timezone(timedelta(hours=9))
FILMS = json.loads((HERE / "films.json").read_text(encoding="utf-8"))


def load_env():
    env = {}
    path = HERE / ".env"
    if path.exists():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            key, sep, value = line.partition("=")
            if sep and not key.strip().startswith("#"):
                env[key.strip()] = value.strip().strip("\"'")
    return env


ENV = load_env()


class ApiError(Exception):
    """사용자에게 보여도 되는 문구만 담는다. 주소(키 포함)는 절대 넣지 않는다."""


def fetch(base, name, **params):
    request = urllib.request.Request(base + "?" + urllib.parse.urlencode(params), headers={"User-Agent": "movie-lab/1.0"})
    reason = "연결 실패"
    for attempt in range(2):
        try:
            with urllib.request.urlopen(request, timeout=12) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            reason = f"응답 코드 {error.code}"
            if error.code in (400, 401, 403, 404):
                break
        except (OSError, ValueError):
            reason = "연결 실패 또는 시간 초과"
        time.sleep(0.6)
    raise ApiError(f"{name} 조회 실패 ({reason})") from None


def need(key):
    if not ENV.get(key):
        raise ApiError(f".env 파일에 {key}가 없습니다.")
    return ENV[key]


def playable(key):
    """외부 페이지 재생이 막힌 영상은 oEmbed가 401/403을 돌려준다."""
    try:
        fetch("https://www.youtube.com/oembed", "YouTube", url=f"https://www.youtube.com/watch?v={key}", format="json")
        return True
    except ApiError:
        return False


def pick_trailer(videos, preferred=None):
    # 한국어 우선, 없으면 영어. 둘 다 없으면 None
    kinds, langs = {"Trailer": 0, "Teaser": 1}, {"ko": 0, "en": 1}
    found = [v for v in videos if v.get("site") == "YouTube" and v.get("type") in kinds and v.get("iso_639_1") in langs]
    found.sort(key=lambda v: (v["key"] != preferred, langs[v["iso_639_1"]], kinds[v["type"]], not v.get("official")))
    for video in found[:4]:
        if playable(video["key"]):
            return {"key": video["key"], "lang": video["iso_639_1"], "embed": True}
    return {"key": found[0]["key"], "lang": found[0]["iso_639_1"], "embed": False} if found else None


def movie(film):
    base, key = f"https://api.themoviedb.org/3/movie/{film['id']}", need("TMDB_API_KEY")
    d = fetch(base, "TMDB", api_key=key, language="ko-KR", include_video_language="ko,en,null",
              append_to_response="credits,videos,watch/providers,release_dates")
    overview, lang = d.get("overview") or "", "ko"
    if not overview:
        overview, lang = fetch(base, "TMDB", api_key=key, language="en-US").get("overview") or "", "en"
    korea = next((r["release_dates"] for r in d["release_dates"]["results"] if r["iso_3166_1"] == "KR"), [])
    cinema = sorted(r["release_date"][:10] for r in korea if r["type"] in (2, 3))
    offers = d["watch/providers"]["results"].get("KR", {})
    ott = {name: [{"name": p["provider_name"], "logo": p["logo_path"]} for p in offers.get(kind, [])]
           for name, kind in (("구독", "flatrate"), ("무료", "free"), ("대여", "rent"), ("구매", "buy"))}
    return {**film, "title": d["title"], "original": d["original_title"], "poster": film.get("posterPath") or d["poster_path"], "backdrop": d.get("backdrop_path"),
            "released": d["release_date"], "releasedKr": cinema[0] if cinema else None,
            "grade": next((r["certification"] for r in korea if r.get("certification")), None),
            "rating": d["vote_average"], "votes": d["vote_count"], "runtime": d.get("runtime"),
            "overview": overview, "overviewLang": lang,
            "directors": [c["name"] for c in d["credits"]["crew"] if c["job"] == "Director"],
            "cast": [{"name": c["name"], "role": c["character"], "photo": c["profile_path"]} for c in d["credits"]["cast"][:6]],
            "trailer": pick_trailer(d["videos"]["results"], film.get("video")), "ott": {k: v for k, v in ott.items() if v},
            "ottLink": offers.get("link")}


_movies, _movies_lock, _box, _box_lock = {}, threading.Lock(), {}, threading.Lock()


def movies():
    def one(film):
        saved = _movies.get(film["id"])
        if saved and time.time() - saved[0] < 6 * 3600:
            return saved[1]
        try:
            result = movie(film)
        except ApiError as error:
            return {**film, "error": str(error)}
        except (KeyError, TypeError, IndexError):
            return {**film, "error": "TMDB 응답 형식이 예상과 다릅니다."}
        _movies[film["id"]] = (time.time(), result)
        return result
    with _movies_lock, ThreadPoolExecutor(7) as pool:
        return {"movies": list(pool.map(one, FILMS))}


def box_office():
    """어제(한국 시간)부터 거슬러 올라가 집계가 있는 가장 최근 날짜를 쓴다."""
    with _box_lock:
        if _box and time.time() - _box["at"] < 1800:
            return _box["data"]
        for back in range(1, 5):
            day = (datetime.now(KST) - timedelta(days=back)).strftime("%Y%m%d")
            d = fetch("https://www.kobis.or.kr/kobisopenapi/webservice/rest/boxoffice/searchDailyBoxOfficeList.json",
                      "KOBIS", key=need("KOBIS_API_KEY"), targetDt=day)
            if "faultInfo" in d:
                raise ApiError("KOBIS가 요청을 거절했습니다. .env의 KOBIS_API_KEY를 확인하세요.")
            rows = d.get("boxOfficeResult", {}).get("dailyBoxOfficeList", [])
            if rows:
                data = {"date": f"{day[:4]}-{day[4:6]}-{day[6:]}", "rows": [
                    {"rank": int(r["rank"]), "change": int(r["rankInten"]), "isNew": r["rankOldAndNew"] == "NEW",
                     "title": r["movieNm"], "opened": r["openDt"].strip(), "audience": int(r["audiCnt"]),
                     "sales": int(r["salesAmt"])} for r in rows]}
                _box.update(at=time.time(), data=data)
                return data
        raise ApiError("최근 4일의 박스오피스 집계가 없습니다.")


_secret = {}


def secret():
    """38편을 모두 본 뒤에만 화면이 묻는 숨은 39번째 영화 〈바튼 아카데미〉. 전체 목록에는 넣지 않는다."""
    if not _secret or time.time() - _secret["at"] > 6 * 3600:
        try:
            _secret.update(data=movie({"id": 840430}), at=time.time())
        except (KeyError, TypeError, IndexError):
            raise ApiError("TMDB 응답 형식이 예상과 다릅니다.") from None
    return {"movie": _secret["data"]}


_book, _book_lock = {}, threading.Lock()
_info, _match, _film = {}, {}, {}
plain = lambda s: re.sub(r"[\W_]+", "", s or "").lower()


def kobis_info(code):
    """KOBIS 영화 상세 정보. 영화 코드로 찾으므로 제목이 같은 다른 영화와 섞이지 않는다."""
    if code not in _info:
        d = fetch("https://www.kobis.or.kr/kobisopenapi/webservice/rest/movie/searchMovieInfo.json", "KOBIS 영화 정보",
                  key=need("KOBIS_API_KEY"), movieCd=code)
        info = d.get("movieInfoResult", {}).get("movieInfo") or {}
        if not info.get("movieNm"):
            raise ApiError("KOBIS에서 이 영화를 찾지 못했습니다.")
        _info[code] = info
    return _info[code]


def tmdb_match(code):
    """제목(한국어·영어·원제)이 똑같고 제작·개봉 연도가 1년 안쪽인 영화만 같은 영화로 본다. 아니면 None."""
    if code in _match:
        return _match[code]
    info = kobis_info(code)
    names = [n for n in (info["movieNm"], info.get("movieNmEn"), info.get("movieNmOg")) if n]
    years = {int(y[:4]) for y in (info.get("prdtYear"), info.get("openDt")) if y}
    found = None
    for name in names:
        results = fetch("https://api.themoviedb.org/3/search/movie", "TMDB", api_key=need("TMDB_API_KEY"), query=name, language="ko-KR")["results"]
        for m in results:
            year = int((m.get("release_date") or "0")[:4] or 0)
            if {plain(m["title"]), plain(m["original_title"])} & {plain(n) for n in names} and any(abs(year - y) <= 1 for y in years):
                found = {"id": m["id"]}
                break
        if found:
            break
    _match[code] = found
    return found


def film_page(code):
    """상세 페이지 한 편. KOBIS 정보를 바탕으로 하고, 같은 영화가 확인되면 TMDB 정보를 더한다."""
    if not re.fullmatch(r"\w{6,12}", code, re.A):
        raise ApiError("영화 번호가 올바르지 않습니다.")
    try:
        booking()  # 주소로 바로 열어도 순위와 예매율이 나오도록 먼저 채운다
    except ApiError:
        pass
    saved = _film.get(code)
    if not saved or time.time() - saved[0] > 6 * 3600:
        info, extra = kobis_info(code), None
        try:
            same = tmdb_match(code)
            known = next((f for f in FILMS if same and f["id"] == same["id"]), {})  # 목록에 있는 영화면 재생이 확인된 예고편을 쓴다
            extra = movie({"id": same["id"], **{k: known[k] for k in ("video", "posterPath") if k in known}}) if same else None
        except (ApiError, KeyError, TypeError, ValueError):
            same = None
        opened = info.get("openDt") or ""
        saved = (time.time(), {"code": code, "title": info["movieNm"], "english": info.get("movieNmEn") or "",
                 "opened": f"{opened[:4]}-{opened[4:6]}-{opened[6:]}" if len(opened) == 8 else None,
                 "runtime": info.get("showTm") or None, "genres": [g["genreNm"] for g in info.get("genres", [])],
                 "nations": [n["nationNm"] for n in info.get("nations", [])],
                 "grade": next((a["watchGradeNm"] for a in info.get("audits", []) if a.get("watchGradeNm")), None),
                 "directors": [d["peopleNm"] for d in info.get("directors", [])],
                 "actors": [{"name": a["peopleNm"], "role": a.get("cast") or ""} for a in info.get("actors", [])[:8]],
                 "tmdb": extra})
        if extra or not same:
            _film[code] = saved
    row = next((r for r in _book.get("data", {}).get("rows", []) if r["code"] == code), None)
    return {**saved[1], "booking": row and {"rank": row["rank"], "rate": row["rate"], "when": _book["data"]["when"]}}


def booking():
    """KOBIS 누리집에 공개된 실시간 예매율 상위 10편. 오픈 API에는 예매율이 없어 공개 조회 화면을 읽고, 10분 동안 다시 묻지 않는다."""
    page = "https://www.kobis.or.kr/kobis/business/stat/boxs/findRealTicketList.do"
    text = lambda cell: " ".join(html.unescape(re.sub("<[^>]+>", " ", cell)).split())
    with _book_lock:
        if _book and time.time() - _book["at"] < 600:
            return _book["data"]
        opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        opener.addheaders = [("User-Agent", "Mozilla/5.0 movie-lab/1.0"), ("Referer", page)]
        try:
            with opener.open(page, timeout=12) as response:
                form = re.search(r'<form[^>]*id="searchForm".*?</form>', response.read().decode("utf-8", "replace"), re.S)
            fields = {}
            for tag in re.findall(r"<input[^>]*>", form.group(0) if form else ""):
                name, value = re.search(r'name="([^"]*)"', tag), re.search(r'value="([^"]*)"', tag)
                if name and ('type="hidden"' in tag or "checked" in tag):
                    fields[name.group(1)] = value.group(1) if value else ""
            fields.update(loadEnd="0", dmlMode="search")
            with opener.open(page, urllib.parse.urlencode(fields).encode(), timeout=15) as response:
                body = response.read().decode("utf-8", "replace")
        except (OSError, ValueError):
            raise ApiError("KOBIS 예매율 조회 실패 (연결 실패 또는 시간 초과)") from None
        rows = []
        for line in re.findall(r"<tr.*?</tr>", body, re.S):
            cells = [text(c) for c in re.findall(r"<td.*?</td>", line, re.S)]
            if len(cells) >= 8 and cells[0].isdigit() and re.fullmatch(r"[\d.]+%", cells[3]):
                dates = re.findall(r"\d{4}-\d{2}-\d{2}", cells[2])
                code = re.search(r"mstView\(\s*'movie'\s*,\s*'(\w+)'", line)
                rows.append({"rank": int(cells[0]), "code": code.group(1) if code else None, "title": cells[1], "opened": dates[-1] if dates else None,
                             "rate": float(cells[3][:-1]), "audience": int(cells[6].replace(",", "") or 0)})
        when = re.search(r"조회일시\s*:\s*([\d/]+ [\d:]+)", body)
        if not rows or not when:
            raise ApiError("KOBIS 예매율 화면에서 자료를 찾지 못했습니다.")
        rows = rows[:10]
        data = {"when": when.group(1).replace("/", "."), "rows": rows}
        _book.update(at=time.time(), data=data)
        return data


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        # 정해진 주소만 응답하므로 .env 같은 다른 파일은 열리지 않는다.
        path, _, query = self.path.partition("?")
        if path == "/movie":
            return self.reply(200, "text/html; charset=utf-8", (HERE / "movie.html").read_bytes())
        if path == "/game.html":
            return self.reply(200, "text/html; charset=utf-8", (HERE / "game.html").read_bytes())
        if path in ("/", "/index.html"):
            return self.reply(200, "text/html; charset=utf-8", (HERE / "index.html").read_bytes())
        images = {f"/images/{p.name}": p for p in (HERE / "images").glob("*.jpg")}
        if path in images:
            return self.reply(200, "image/jpeg", images[path].read_bytes())
        api = {"/api/movies": movies, "/api/boxoffice": box_office, "/api/booking": booking, "/api/secret": secret,
               "/api/film": lambda: film_page(urllib.parse.parse_qs(query).get("code", [""])[0])}.get(path)
        if not api:
            return self.reply(404, "text/plain; charset=utf-8", "없는 주소입니다.".encode())
        try:
            status, body = 200, api()
        except ApiError as error:
            status, body = 502, {"error": str(error)}
        except Exception as error:  # 예외 내용에는 주소가 섞일 수 있어 종류만 남긴다
            print("오류:", type(error).__name__, file=sys.stderr)
            status, body = 500, {"error": "서버에서 자료를 처리하지 못했습니다."}
        self.reply(status, "application/json; charset=utf-8", json.dumps(body, ensure_ascii=False).encode())

    def reply(self, status, kind, body):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            self.wfile.write(body)
        except ConnectionError:
            pass

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        sys.exit(f"{PORT} 포트를 이미 쓰고 있습니다. 서버가 켜져 있는지 확인하세요.")
    for name in ("TMDB_API_KEY", "KOBIS_API_KEY"):
        if not ENV.get(name):
            print(f"주의: .env에 {name}가 없습니다.")
    threading.Thread(target=movies, daemon=True).start()
    print(f"크리스마스 영화관: http://127.0.0.1:{PORT}  (끄려면 Ctrl+C)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
