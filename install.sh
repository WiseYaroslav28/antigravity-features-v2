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
echo "  🚀 AntiGravity Features (Toolkit) Installer ($PLATFORM_LABEL)"
echo "     12 Languages (OS Auto-Detect) + Context Monitor + CrossMem"
echo "================================================================"
echo ""

# If invoked via sudo, resolve the real non-root user's home so ~/.antigravity-features-v2 & ~/.gemini stay owned by them
TARGET_USER="${SUDO_USER:-$USER}"
TARGET_HOME="$HOME"
if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
    if command -v getent >/dev/null 2>&1; then
        RESOLVED_HOME="$(getent passwd "$SUDO_USER" | cut -d: -f6)"
        [ -n "$RESOLVED_HOME" ] && TARGET_HOME="$RESOLVED_HOME"
    else
        RESOLVED_HOME="$(eval echo "~$SUDO_USER" 2>/dev/null || true)"
        [ -n "$RESOLVED_HOME" ] && TARGET_HOME="$RESOLVED_HOME"
    fi
fi

# Расширяем PATH для Homebrew (macOS/Linux), Volta, fnm, NVM и пользовательских бинарников
export PATH="/opt/homebrew/bin:/usr/local/bin:$TARGET_HOME/.local/bin:$TARGET_HOME/.volta/bin:$TARGET_HOME/.local/share/fnm:$PATH"
if [ -s "$TARGET_HOME/.nvm/nvm.sh" ]; then
    # shellcheck disable=SC1090
    . "$TARGET_HOME/.nvm/nvm.sh" >/dev/null 2>&1 || true
fi

# @electron/asar 4 is an ES module required by auto_patcher.cjs.
NODE_BIN="$(command -v node || true)"
NODE_VERSION=""
if [ -n "$NODE_BIN" ]; then
    NODE_VERSION="$("$NODE_BIN" --version 2>/dev/null || true)"
fi
if [[ ! "$NODE_VERSION" =~ ^v([0-9]+)\.([0-9]+)\.[0-9]+$ ]] ||
   (( BASH_REMATCH[1] < 22 || (BASH_REMATCH[1] == 22 && BASH_REMATCH[2] < 12) )); then
    echo "[ОШИБКА] Требуется Node.js 22.12.0 или новее (сейчас ${NODE_VERSION:-не найден}). Установите Node.js LTS с https://nodejs.org/ и повторите запуск в новом терминале." >&2
    exit 1
fi

REPO_URL="https://github.com/WiseYaroslav28/antigravity-features-v2.git"
TARBALL_URL="https://codeload.github.com/WiseYaroslav28/antigravity-features-v2/tar.gz/refs/heads/main"

# Определяем целевую папку: если скрипт запущен локально из уже клонированного репозитория — используем её, иначе ~/.antigravity-features-v2
SCRIPT_DIR=""
if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "${BASH_SOURCE[0]}" ]; then
    CANDIDATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    if [ -f "$CANDIDATE_DIR/auto_patcher.cjs" ] && [ -f "$CANDIDATE_DIR/localization_injected.js" ]; then
        SCRIPT_DIR="$CANDIDATE_DIR"
    fi
fi

INSTALL_DIR="${SCRIPT_DIR:-$TARGET_HOME/.antigravity-features-v2}"

if [ ! -f "$INSTALL_DIR/auto_patcher.cjs" ]; then
    echo "[0/3] Загрузка репозитория AntiGravity Features в $INSTALL_DIR..."
    mkdir -p "$INSTALL_DIR"
    if command -v git >/dev/null 2>&1; then
        git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
    else
        curl -fsSL "$TARBALL_URL" | tar -xz -C "$INSTALL_DIR" --strip-components=1
    fi
elif [ -z "$SCRIPT_DIR" ] && [ -d "$INSTALL_DIR/.git" ] && command -v git >/dev/null 2>&1; then
    echo "[0/3] Обновление существующей копии в $INSTALL_DIR..."
    git -C "$INSTALL_DIR" fetch origin main
    git -C "$INSTALL_DIR" reset --hard FETCH_HEAD
elif [ -z "$SCRIPT_DIR" ]; then
    curl -fsSL "$TARBALL_URL" | tar -xz -C "$INSTALL_DIR" --strip-components=1
fi

cd "$INSTALL_DIR"

echo "[1/3] Синхронизация npm-зависимостей..."
npm install --no-audit --no-fund
echo "[2/3] Подключение CrossMem и регистрация AntiGravity Features..."
MCP_FILES=("$TARGET_HOME/.gemini/config/mcp_config.json")
if [ -d "$TARGET_HOME/.gemini/antigravity" ]; then
    MCP_FILES+=("$TARGET_HOME/.gemini/antigravity/mcp_config.json")
fi
"$NODE_BIN" --input-type=module -e "import { installFeaturesIntegration } from './crossmem_bridge.js'; await installFeaturesIntegration(process.cwd(), process.argv.slice(1));" "${MCP_FILES[@]}"

# Keep user ownership if installer was launched via sudo
if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
    chown -R "$SUDO_USER" "$INSTALL_DIR" "$TARGET_HOME/.gemini/config" 2>/dev/null || true
    [ -d "$TARGET_HOME/.gemini/antigravity" ] && chown "$SUDO_USER" "$TARGET_HOME/.gemini/antigravity/mcp_config.json" 2>/dev/null || true
fi

# Linux: resolve AntiGravity install directory (Debian/Ubuntu .deb, /opt tarball, AUR, user-local, .desktop)
LINUX_APP_DIR=""
if [ "$IS_LINUX" -eq 1 ]; then
    resolve_linux_candidate() {
        local p="$1"
        [ -z "$p" ] && return 1
        [ ! -e "$p" ] && return 1
        if command -v readlink >/dev/null 2>&1; then
            p="$(readlink -f "$p" 2>/dev/null || echo "$p")"
        fi
        if [ -f "$p" ]; then
            if [ "$(basename "$p")" = "app.asar" ]; then
                echo "$(dirname "$(dirname "$p")")"
                return 0
            fi
            local d="$(dirname "$p")"
            if [ -f "$d/resources/app.asar" ]; then
                echo "$d"
                return 0
            fi
            local up="$(dirname "$d")"
            if [ -f "$up/resources/app.asar" ]; then
                echo "$up"
                return 0
            fi
            return 1
        fi
        if [ -f "$p/resources/app.asar" ]; then
            echo "$p"
            return 0
        fi
        if [ "$(basename "$p")" = "resources" ] && [ -f "$p/app.asar" ]; then
            echo "$(dirname "$p")"
            return 0
        fi
        return 1
    }

    for ENV_CAND in "${AG_APP_DIR:-}" "${AG_APP_BUNDLE:-}"; do
        if FOUND="$(resolve_linux_candidate "$ENV_CAND")"; then
            LINUX_APP_DIR="$FOUND"
            break
        fi
    done

    if [ -z "$LINUX_APP_DIR" ]; then
        for BIN_NAME in antigravity antigravity-ide Antigravity; do
            BIN_PATH="$(command -v "$BIN_NAME" 2>/dev/null || true)"
            if [ -n "$BIN_PATH" ] && FOUND="$(resolve_linux_candidate "$BIN_PATH")"; then
                LINUX_APP_DIR="$FOUND"
                break
            fi
        done
    fi

    if [ -z "$LINUX_APP_DIR" ]; then
        for DIR_CAND in \
            "/usr/share/antigravity" \
            "/usr/share/antigravity-ide" \
            "/opt/antigravity" \
            "/opt/Antigravity" \
            "/opt/antigravity-ide" \
            "/opt/google/antigravity" \
            "/usr/lib/antigravity" \
            "/usr/local/lib/antigravity" \
            "/usr/local/share/antigravity" \
            "$TARGET_HOME/.local/share/antigravity" \
            "$TARGET_HOME/.local/share/Antigravity" \
            "$TARGET_HOME/.local/share/antigravity-ide" \
            "$TARGET_HOME/Applications/antigravity" \
            "$TARGET_HOME/Applications/Antigravity" \
            "$TARGET_HOME/antigravity" \
            "$TARGET_HOME/Antigravity"; do
            if FOUND="$(resolve_linux_candidate "$DIR_CAND")"; then
                LINUX_APP_DIR="$FOUND"
                break
            fi
        done
    fi

    if [ -z "$LINUX_APP_DIR" ]; then
        echo "[ОШИБКА] Не удалось автоматически найти установленный Google AntiGravity (resources/app.asar) на Linux."
        echo "Укажите папку установки вручную через AG_APP_DIR:"
        echo "  AG_APP_DIR=/opt/antigravity curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/antigravity-features-v2/main/install.sh | bash"
        exit 1
    fi

    export AG_APP_DIR="$LINUX_APP_DIR"
    echo "[Linux] Обнаружен Google AntiGravity: $LINUX_APP_DIR"
fi

if [ "$IS_MAC" -eq 1 ]; then
    echo "[3/3] Сборка, применение патча app.asar и подпись бандла (codesign)..."
else
    echo "[3/3] Сборка и применение патча app.asar..."
fi

"$NODE_BIN" "$INSTALL_DIR/auto_patcher.cjs"

# Linux: if system directory (/usr/share/antigravity or /opt/antigravity) is root-owned, elevate ONLY the copy step via sudo
if [ "$IS_LINUX" -eq 1 ] && [ -n "$LINUX_APP_DIR" ] && [ -f "$INSTALL_DIR/app.asar.patched" ]; then
    LINUX_RES_DIR="$LINUX_APP_DIR/resources"
    LINUX_ASAR="$LINUX_RES_DIR/app.asar"
    LINUX_BAK="$LINUX_RES_DIR/app.asar.bak"
    IS_APPLIED=$("$NODE_BIN" -e 'const fs=require("fs");try{process.stdout.write(fs.readFileSync(process.argv[1]).includes("// BEGIN ANTIGRAVITY TRANSLATION INJECTION")?"1":"0");}catch(e){process.stdout.write("0");}' "$LINUX_ASAR")
    if [ "$IS_APPLIED" != "1" ]; then
        echo "[Linux] Папка $LINUX_RES_DIR принадлежит root — применяем патч app.asar через sudo..."
        if [ "$(id -u)" -eq 0 ]; then
            [ ! -f "$LINUX_BAK" ] && cp -f "$LINUX_ASAR" "$LINUX_BAK"
            cp -f "$INSTALL_DIR/app.asar.patched" "$LINUX_ASAR"
            chmod 644 "$LINUX_ASAR" 2>/dev/null || true
        elif command -v sudo >/dev/null 2>&1; then
            [ ! -f "$LINUX_BAK" ] && sudo cp -f "$LINUX_ASAR" "$LINUX_BAK"
            sudo cp -f "$INSTALL_DIR/app.asar.patched" "$LINUX_ASAR"
            sudo chmod 644 "$LINUX_ASAR" 2>/dev/null || true
        else
            echo "[ВНИМАНИЕ] Установите патч с правами root вручную:"
            echo "  su -c 'cp -f \"$INSTALL_DIR/app.asar.patched\" \"$LINUX_ASAR\"'"
            exit 1
        fi
        echo "[Linux] Патч app.asar успешно применён!"
    fi
fi

# Finalize unified CrossMem setup, offline index, Core Daemon, and fresh Setup Wizard
WIZARD_OPENED=0
INTERACTIVE_FLAG="0"
if [ -z "${CI:-}" ] && [ -z "${CROSSMEM_NON_INTERACTIVE:-}" ] && [ "${CROSSMEM_NO_OPEN:-0}" != "1" ] && { [ -t 1 ] || [ -e /dev/tty ]; }; then
    INTERACTIVE_FLAG="1"
fi
POST_OUT=""
if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ] && command -v sudo >/dev/null 2>&1; then
    POST_OUT="$(sudo -u "$SUDO_USER" HOME="$TARGET_HOME" "$NODE_BIN" --input-type=module -e "import { runCrossmemPostInstall } from './crossmem_bridge.js'; const r = runCrossmemPostInstall(process.cwd(), { interactive: process.argv[1] === '1' }); console.log(JSON.stringify(r));" "$INTERACTIVE_FLAG" 2>/dev/null || true)"
else
    POST_OUT="$("$NODE_BIN" --input-type=module -e "import { runCrossmemPostInstall } from './crossmem_bridge.js'; const r = runCrossmemPostInstall(process.cwd(), { interactive: process.argv[1] === '1' }); console.log(JSON.stringify(r));" "$INTERACTIVE_FLAG" 2>/dev/null || true)"
fi
if echo "$POST_OUT" | grep -q '"wizardOpened"[[:space:]]*:[[:space:]]*true'; then
    WIZARD_OPENED=1
fi
CORE_PORT="$(printf '%s' "$POST_OUT" | sed -n 's/.*"corePort"[[:space:]]*:[[:space:]]*\([0-9][0-9]*\).*/\1/p' | head -n1)"
CORE_PORT="${CORE_PORT:-39229}"

echo ""
echo "================================================================"
echo "  ✅ Installation complete! / Установка успешно завершена!"
if [ "$IS_MAC" -eq 1 ]; then
    echo "  Restart Google AntiGravity (Cmd+Q and reopen) to activate"
else
    echo "  Restart Google AntiGravity (close & reopen) to activate"
fi
echo "  AntiGravity Features (Toolkit) with automatic OS language detection."
if [ "$WIZARD_OPENED" -eq 1 ]; then
    echo "  🧭 Opened 1-minute Setup Wizard: http://127.0.0.1:${CORE_PORT}/?view=wizard"
else
    echo "  🧭 Setup Wizard: http://127.0.0.1:${CORE_PORT}/?view=wizard"
fi
echo "  ⭐ Star on GitHub:"
echo "     https://github.com/WiseYaroslav28/antigravity-features-v2"
echo "================================================================"
