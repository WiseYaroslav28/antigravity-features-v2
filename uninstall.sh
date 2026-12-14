#!/usr/bin/env bash
set -e

OS_NAME="$(uname -s)"
IS_MAC=0
IS_LINUX=0
if [ "$OS_NAME" = "Darwin" ]; then
    IS_MAC=1
    PLATFORM_LABEL="macOS"
elif [ "$OS_NAME" = "Linux" ]; then
    IS_LINUX=1
    PLATFORM_LABEL="Linux"
else
    PLATFORM_LABEL="$OS_NAME"
fi

echo "================================================================"
echo "  🗑️ Удаление AntiGravity Features (Toolkit) ($PLATFORM_LABEL)"
echo "================================================================"
echo ""

TARGET_HOME="$HOME"
if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
    if command -v getent >/dev/null 2>&1; then
        RESOLVED_HOME="$(getent passwd "$SUDO_USER" | cut -d: -f6)"
        [ -n "$RESOLVED_HOME" ] && TARGET_HOME="$RESOLVED_HOME"
    fi
fi

export PATH="/opt/homebrew/bin:/usr/local/bin:$TARGET_HOME/.local/bin:$TARGET_HOME/.volta/bin:$TARGET_HOME/.local/share/fnm:$PATH"
if [ -s "$TARGET_HOME/.nvm/nvm.sh" ]; then
    # shellcheck disable=SC1090
    . "$TARGET_HOME/.nvm/nvm.sh" >/dev/null 2>&1 || true
fi

if ! command -v node >/dev/null 2>&1; then
    echo "[ОШИБКА] Node.js не найден в системе!"
    exit 1
fi

NODE_BIN=$(command -v node)
INSTALL_DIR="$TARGET_HOME/.antigravity-features-v2"

# Resolve platform paths
APP_DIR=""
EXE_PATH=""
RESOURCES_DIR=""
USER_STATE_FILE=""

if [ "$IS_MAC" -eq 1 ]; then
    APP_DIR="/Applications/Antigravity.app"
    for CANDIDATE in "/Applications/Antigravity.app" "/Applications/Antigravity IDE.app" "$TARGET_HOME/Applications/Antigravity.app" "$TARGET_HOME/Applications/Antigravity IDE.app"; do
        if [ -d "$CANDIDATE" ]; then
            APP_DIR="$CANDIDATE"
            break
        fi
    done
    EXE_PATH="$APP_DIR/Contents/MacOS/Antigravity"
    RESOURCES_DIR="$APP_DIR/Contents/Resources"
    USER_STATE_FILE="$TARGET_HOME/Library/Application Support/Antigravity/antigravity-window-state.json"
else
    # Linux discovery
    for ENV_CAND in "${AG_APP_DIR:-}" "${AG_APP_BUNDLE:-}"; do
        if [ -n "$ENV_CAND" ] && [ -f "$ENV_CAND/resources/app.asar" ]; then
            APP_DIR="$ENV_CAND"
            break
        fi
    done
    if [ -z "$APP_DIR" ] && [ -f "$INSTALL_DIR/backups/app-dir.json" ]; then
        CACHED_DIR=$("$NODE_BIN" -e 'const fs=require("fs");try{const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));if(j&&j.appDir)process.stdout.write(j.appDir);}catch(e){}' "$INSTALL_DIR/backups/app-dir.json")
        [ -n "$CACHED_DIR" ] && [ -f "$CACHED_DIR/resources/app.asar" ] && APP_DIR="$CACHED_DIR"
    fi
    if [ -z "$APP_DIR" ]; then
        for BIN_NAME in antigravity antigravity-ide Antigravity; do
            BIN_PATH="$(command -v "$BIN_NAME" 2>/dev/null || true)"
            if [ -n "$BIN_PATH" ]; then
                REAL_BIN="$(readlink -f "$BIN_PATH" 2>/dev/null || echo "$BIN_PATH")"
                D="$(dirname "$REAL_BIN")"
                if [ -f "$D/resources/app.asar" ]; then APP_DIR="$D"; break; fi
                UP="$(dirname "$D")"
                if [ -f "$UP/resources/app.asar" ]; then APP_DIR="$UP"; break; fi
            fi
        done
    fi
    if [ -z "$APP_DIR" ]; then
        for DIR_CAND in \
            "/usr/share/antigravity" \
            "/usr/share/antigravity-ide" \
            "/opt/antigravity" \
            "/opt/Antigravity" \
            "/opt/antigravity-ide" \
            "/opt/google/antigravity" \
            "/usr/lib/antigravity" \
            "/usr/local/lib/antigravity" \
            "$TARGET_HOME/.local/share/antigravity" \
            "$TARGET_HOME/.local/share/Antigravity" \
            "$TARGET_HOME/Applications/antigravity" \
            "$TARGET_HOME/Applications/Antigravity"; do
            if [ -f "$DIR_CAND/resources/app.asar" ]; then
                APP_DIR="$DIR_CAND"
                break
            fi
        done
    fi
    APP_DIR="${APP_DIR:-/usr/share/antigravity}"
    for E in "$APP_DIR/antigravity" "$APP_DIR/Antigravity" "$APP_DIR/bin/antigravity" "/usr/bin/antigravity"; do
        if [ -x "$E" ]; then EXE_PATH="$E"; break; fi
    done
    EXE_PATH="${EXE_PATH:-$APP_DIR/antigravity}"
    RESOURCES_DIR="$APP_DIR/resources"
    USER_STATE_FILE="${XDG_CONFIG_HOME:-$TARGET_HOME/.config}/Antigravity/antigravity-window-state.json"
fi

# Fast path via Node uninstaller when target resources dir is user-writable
if [ -f "$INSTALL_DIR/uninstaller.cjs" ] && [ -d "$INSTALL_DIR/node_modules/@electron/asar" ] && [ -w "$RESOURCES_DIR" ]; then
    AG_APP_DIR="$APP_DIR" "$NODE_BIN" "$INSTALL_DIR/uninstaller.cjs" --cli
    sleep 2
    exit 0
fi

echo "[1/3] Очистка регистрации MCP-сервера из mcp_config.json..."
for CFG_PATH in "$TARGET_HOME/.gemini/config/mcp_config.json" "$TARGET_HOME/.gemini/antigravity/mcp_config.json"; do
    if [ -f "$CFG_PATH" ]; then
        "$NODE_BIN" -e '
const fs = require("fs");
const p = process.argv[1];
try {
  const cfg = JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
  const bundled = cfg?.mcpServers?.crossmem?.args?.[0] === require("path").join(process.argv[2], "crossmem-bundle", "bin", "crossmem.js");
  if (bundled || cfg?.mcpServers?.["antigravity-features-v2"]) {
    delete cfg.mcpServers["antigravity-features-v2"];
    if (bundled) delete cfg.mcpServers.crossmem;
    fs.writeFileSync(p, JSON.stringify(cfg, null, 2) + "\n", "utf8");
  }
} catch (e) {}
' "$CFG_PATH" "$INSTALL_DIR"
    fi
done

ASAR_PATH="$RESOURCES_DIR/app.asar"
BAK_PATH="$RESOURCES_DIR/app.asar.bak"

WAS_RUNNING=0
if [ -n "$EXE_PATH" ] && pgrep -f "$EXE_PATH" >/dev/null 2>&1; then
    WAS_RUNNING=1
    echo "[2/3] Закрытие открытых окон AntiGravity..."
    if [ "$IS_MAC" -eq 1 ]; then
        pkill -f "$EXE_PATH" >/dev/null 2>&1 || killall Antigravity >/dev/null 2>&1 || true
    else
        pkill -f "$EXE_PATH" >/dev/null 2>&1 || true
    fi
    sleep 2
fi

run_priv() {
    if [ -w "$RESOURCES_DIR" ] || [ "$(id -u)" -eq 0 ]; then
        "$@"
    elif command -v sudo >/dev/null 2>&1; then
        sudo "$@"
    else
        "$@"
    fi
}

echo "[3/3] Восстановление заводского app.asar..."
RESTORED=0
if [ -f "$BAK_PATH" ]; then
    IS_CLEAN=$("$NODE_BIN" -e 'const fs=require("fs");const b=fs.readFileSync(process.argv[1]);process.stdout.write(b.includes("// BEGIN ANTIGRAVITY TRANSLATION INJECTION")?"0":"1");' "$BAK_PATH")
    if [ "$IS_CLEAN" = "1" ]; then
        run_priv cp -f "$BAK_PATH" "$ASAR_PATH"
        RESTORED=1
    fi
fi

if [ "$RESTORED" = "0" ] && [ -f "$ASAR_PATH" ]; then
    TMP_WORK=$(mktemp -d)
    (
        cd "$TMP_WORK"
        if [ -f "$INSTALL_DIR/auto_patcher.cjs" ] && [ -d "$INSTALL_DIR/node_modules/@electron/asar" ]; then
            AG_APP_DIR="$APP_DIR" "$NODE_BIN" "$INSTALL_DIR/auto_patcher.cjs" --unpatch-to "$TMP_WORK/clean.asar" --force-surgical-unpatch
        else
            npm init -y >/dev/null 2>&1
            npm install @electron/asar --no-audit --no-fund >/dev/null 2>&1
            curl -fsSL "https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/auto_patcher.cjs" -o "$TMP_WORK/auto_patcher.cjs"
            AG_APP_DIR="$APP_DIR" "$NODE_BIN" "$TMP_WORK/auto_patcher.cjs" --unpatch-to "$TMP_WORK/clean.asar" --force-surgical-unpatch
        fi
        if [ -f "$TMP_WORK/clean.asar" ]; then
            run_priv cp -f "$TMP_WORK/clean.asar" "$ASAR_PATH"
        fi
    )
    rm -rf "$TMP_WORK"
fi

run_priv rm -f "$RESOURCES_DIR/app.asar.bak" "$RESOURCES_DIR/app.asar.patched" "$RESOURCES_DIR/app.asar.old_unpatched"
rm -f "$USER_STATE_FILE"

if [ "$IS_MAC" -eq 1 ] && [ -d "$APP_DIR" ]; then
    FW_DIR="$APP_DIR/Contents/Frameworks"
    EL_FW_DIR="$FW_DIR/Electron Framework.framework/Versions/A"
    codesign --force --sign - "$EL_FW_DIR/Libraries"/*.dylib 2>/dev/null || true
    codesign --force --sign - "$EL_FW_DIR/Helpers"/* 2>/dev/null || true
    find "$FW_DIR" -name "*.framework" -exec codesign --force --sign - {} \; 2>/dev/null || true
    find "$FW_DIR" -name "*.app" -exec codesign --force --sign - {} \; 2>/dev/null || true
    codesign --force --sign - "$APP_DIR" 2>/dev/null || true
    xattr -cr "$APP_DIR" 2>/dev/null || true
fi

rm -rf "$INSTALL_DIR"

if [ "$WAS_RUNNING" = "1" ]; then
    if [ "$IS_MAC" -eq 1 ] && [ -d "$APP_DIR" ]; then
        open -a "$APP_DIR"
    elif [ "$IS_LINUX" -eq 1 ] && [ -x "$EXE_PATH" ]; then
        nohup "$EXE_PATH" >/dev/null 2>&1 &
    fi
fi

echo ""
echo "================================================================"
echo "  ✅ AntiGravity Features полностью удалён! Заводской интерфейс возвращён."
echo "================================================================"
