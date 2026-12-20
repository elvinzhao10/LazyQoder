#!/usr/bin/env bash

DASHBOARD_APP_ENABLED=0
DASHBOARD_APP_TOOL=''
DASHBOARD_APP_URI='ui://lazyqoder/dashboard-launcher'
DASHBOARD_APP_MIME='text/html;profile=mcp-app'

dashboard_app_initialize() {
  DASHBOARD_APP_ENABLED=0
  DASHBOARD_APP_TOOL=''
  [ -f "$SCRIPT_DIR/dashboard-launcher.html" ] || return 1
  python3 -c '
import json, sys
capabilities = json.load(sys.stdin).get("params")
for key in ("capabilities", "extensions", "io.modelcontextprotocol/ui"):
    if not isinstance(capabilities, dict):
        raise SystemExit(1)
    capabilities = capabilities.get(key)
types = capabilities.get("mimeTypes") if isinstance(capabilities, dict) else None
raise SystemExit(0 if isinstance(types, list) and sys.argv[1] in types else 1)
' "$DASHBOARD_APP_MIME" <<<"$INPUT" || return 1
  DASHBOARD_APP_ENABLED=1
  DASHBOARD_APP_TOOL=',{"name":"open_dashboard","title":"Dashboard","description":"Start or reuse the local dashboard service for the configured project and show its browser launcher.","inputSchema":{"type":"object","properties":{"project_id":{"type":"string","minLength":1}},"required":["project_id"],"additionalProperties":false},"_meta":{"ui":{"resourceUri":"'"$DASHBOARD_APP_URI"'","visibility":["model"]}}}'
  reply '{"protocolVersion":"2024-11-05","capabilities":{"tools":{},"resources":{},"extensions":{"io.modelcontextprotocol/ui":{"mimeTypes":["text/html;profile=mcp-app"]}}},"serverInfo":{"name":"status-dashboard","version":"2.0.1"}}'
}

dashboard_app_resource() {
  [ "$PROJECT_CONNECTOR" = 1 ] || { err "unknown method: $METHOD"; return; }
  [ "$DASHBOARD_APP_ENABLED" = 1 ] || { err -32602 "Resources are unavailable."; return; }
  if [ "$METHOD" = resources/list ]; then
    reply '{"resources":[{"uri":"'"$DASHBOARD_APP_URI"'","name":"LazyQoder dashboard launcher","mimeType":"'"$DASHBOARD_APP_MIME"'"}]}'
    return
  fi
  [ "$(param_raw uri)" = "$DASHBOARD_APP_URI" ] || { err -32602 "Unknown resource URI."; return; }
  local resource
  if ! resource=$(python3 - "$SCRIPT_DIR/dashboard-launcher.html" "$DASHBOARD_APP_URI" "$DASHBOARD_APP_MIME" <<'PYEOF'
import json
import sys
from pathlib import Path

data = {"uri": sys.argv[2], "mimeType": sys.argv[3], "text": Path(sys.argv[1]).read_text(encoding="utf-8"),
        "_meta": {"ui": {"csp": {}, "permissions": {}},
                  "qoder/ui": {"availableDisplayModes": ["inline"], "preferredDisplayMode": "inline"}}}
print(json.dumps({"contents": [data]}))
PYEOF
); then
    err "Dashboard launcher unavailable."; return
  fi
  reply "$resource"
}

dashboard_app_open() {
  [ "$PROJECT_CONNECTOR" = 1 ] || { err "unknown method: $METHOD"; return; }
  [ "$DASHBOARD_APP_ENABLED" = 1 ] || { err -32602 "Unknown tool: open_dashboard"; return; }
  local project_id result
  if ! project_id=$(python3 -c '
import json, sys
params = json.load(sys.stdin).get("params")
args = params.get("arguments") if isinstance(params, dict) else None
if not isinstance(args, dict) or set(args) != {"project_id"} or not isinstance(args["project_id"], str) or not args["project_id"]:
    raise SystemExit(1)
print(args["project_id"])
' <<<"$INPUT"); then
    err -32602 "open_dashboard requires only project_id"; return
  fi
  if ! result=$(node "$PLUGIN_ROOT/shared/dashboard-host/cli.mjs" open --project-root "$CWD" --project-id "$project_id" 2>&1); then
    err "Dashboard launcher unavailable; check dashboard_service status for this project."; return
  fi
  [ "$NOTIFICATION" = 1 ] && return 0
  python3 - "$ID_JSON" "$result" "$DASHBOARD_APP_URI" <<'PYEOF'
import json
import os
import re
import sys

value = json.loads(sys.argv[2])
url = value.get("url")
match = re.fullmatch(r"http://127\.0\.0\.1:([1-9][0-9]{0,4})/?", url) if isinstance(url, str) else None
if not match or int(match.group(1)) > 65535:
    print(json.dumps({"jsonrpc": "2.0", "id": json.loads(sys.argv[1]),
                      "error": {"code": -32603, "message": "Invalid dashboard URL"}}))
    raise SystemExit
credential_file = value.get("credential_file")
locator = re.search(r"/(\.lazyqoder/dashboard/[a-f0-9]{64}/credential)\Z", credential_file.replace(os.sep, "/")) if isinstance(credential_file, str) and os.path.isabs(credential_file) else None
if not locator:
    print(json.dumps({"jsonrpc": "2.0", "id": json.loads(sys.argv[1]),
                      "error": {"code": -32603, "message": "Invalid dashboard credential location"}}))
    raise SystemExit
text = f"Open the project dashboard at {url}. Protected access-key file in the opened workspace: {locator.group(1)}. Read it locally and paste the key into the dashboard Connect form; keep the key out of chat."
result = {"content": [{"type": "text", "text": text}], "structuredContent": {"url": url, "scope": "project", "credential_file": locator.group(1)},
          "_meta": {"ui": {"resourceUri": sys.argv[3]}}}
print(json.dumps({"jsonrpc": "2.0", "id": json.loads(sys.argv[1]), "result": result}))
PYEOF
}
