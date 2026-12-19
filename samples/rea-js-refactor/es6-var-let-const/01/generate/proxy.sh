#!/usr/bin/env bash

mitm_proxy() {
    c="${c:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)}"

    export HTTP_PROXY="http://localhost:8080"
    export HTTPS_PROXY="http://localhost:8080"
    export NO_PROXY="localhost,127.0.0.1,::1"
    export NODE_USE_ENV_PROXY=1
    export NODE_EXTRA_CA_CERTS="$HOME/.mitmproxy/mitmproxy-ca-cert.pem"

    old=()
    while IFS= read -r p; do old+=("$p"); done < <(lsof -nP -iTCP:8080 -sTCP:LISTEN -t 2>/dev/null || true)
    if ((${#old[@]})); then
        echo "sniffer: killing previous proxy on :8080 (pids: ${old[*]})"
        kill "${old[@]}" 2>/dev/null || true
        for _ in $(seq 1 50); do
            lsof -nP -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1 || break
            sleep 0.2
        done
        if lsof -nP -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1; then
            kill -9 "${old[@]}" 2>/dev/null || true
            sleep 0.5
        fi
    fi
    mkdir -p "$c/sniff/requests"
    rm -f "$c/sniff/sniffed.mitm" "$c/sniff/mitmdump.log"
    export SNIFF_OUT="$c/sniff/requests"
    ADDON="$c/sniff/sniff_logger.py"
    cat > "$ADDON" <<'PY'
import datetime
import json
import os

from mitmproxy import http

OUT = os.environ.get("SNIFF_OUT", "/tmp")
n = [0]

def response(flow: http.HTTPFlow) -> None:
    req = flow.request
    ts = datetime.datetime.fromtimestamp(req.timestamp_start).strftime("%H%M%S")
    print("SNIFF " + json.dumps({
        "method": req.method,
        "url": req.pretty_url,
        "status": flow.response.status_code if flow.response else None,
        "session": req.headers.get("x-session-id"),
        "mode": req.headers.get("x-kilocode-mode"),
        "ts": ts,
    }, ensure_ascii=False), flush=True)
    if "/chat/completions" not in req.pretty_url:
        return
    n[0] += 1
    for kind, msg in (("req", req), ("res", flow.response)):
        if msg is None:
            continue
        body = msg.get_text(strict=False)
        try:
            data = json.loads(body) if body else None
        except Exception:
            data = {"_raw": body}
        path = os.path.join(OUT, "%s_%02d_%s.json" % (kind, n[0], ts))
        with open(path, "w") as fh:
            json.dump(data, fh, ensure_ascii=False, indent=2)
    print("DUMP chat_completions #%d ts=%s" % (n[0], ts), flush=True)
PY
    nohup mitmdump --set ssl_verify_upstream_trusted_ca="$HOME/workspaces/init/_certs/bundle.pem" \
        --set scripts="$ADDON" --set save_stream_file="$c/sniff/sniffed.mitm" \
        > "$c/sniff/mitmdump.log" 2>&1 &
    echo "sniffer: started pid $! -> $c/sniff/sniffed.mitm"
    for _ in $(seq 1 50); do
        lsof -nP -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1 && break
        sleep 0.2
    done
    lsof -nP -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1 || { echo "sniffer: FAILED to start on :8080" >&2; return 1; }
    return 0
}
