#!/usr/bin/env node
'use strict';

/**
 * GitHub Release & Traffic Analytics Dashboard for antigravity-features-v2
 * Uses official GitHub API via `gh api` (zero servers, zero telemetry).
 *
 * Usage:
 *   npm run stats
 *   node stats.cjs          (last 15 releases + 14-day traffic + saved history)
 *   node stats.cjs --all    (all releases)
 *   node stats.cjs --json   (machine-readable JSON)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const REPO = 'WiseYaroslav28/antigravity-features-v2';
const HISTORY_FILE = path.join(__dirname, 'backups', 'stats-history.json');
const args = new Set(process.argv.slice(2));
const SHOW_ALL = args.has('--all');
const JSON_MODE = args.has('--json');

function ghApi(endpoint) {
    try {
        const out = execFileSync('gh', ['api', endpoint], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
            windowsHide: true
        });
        return JSON.parse(out);
    } catch (err) {
        const stderr = err && err.stderr ? String(err.stderr).trim() : err.message;
        return { __error: stderr };
    }
}

function padRight(str, len) {
    const s = String(str);
    return s.length >= len ? s : s + ' '.repeat(len - s.length);
}

function padLeft(str, len) {
    const s = String(str);
    return s.length >= len ? s : ' '.repeat(len - s.length) + s;
}

function makeBar(value, maxVal, width = 20) {
    if (!maxVal || value <= 0) return '';
    const filled = Math.max(1, Math.round((value / maxVal) * width));
    return '█'.repeat(Math.min(width, filled));
}

function loadHistory() {
    try {
        if (fs.existsSync(HISTORY_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
            if (parsed && typeof parsed === 'object') {
                return {
                    clonesByDay: parsed.clonesByDay || {},
                    viewsByDay: parsed.viewsByDay || {},
                    updatedAt: parsed.updatedAt || null
                };
            }
        }
    } catch (e) {}
    return { clonesByDay: {}, viewsByDay: {}, updatedAt: null };
}

function saveHistory(history, clones, views) {
    try {
        if (clones && Array.isArray(clones.clones)) {
            for (const row of clones.clones) {
                const day = String(row.timestamp || '').slice(0, 10);
                if (day) {
                    history.clonesByDay[day] = {
                        count: Number(row.count) || 0,
                        uniques: Number(row.uniques) || 0
                    };
                }
            }
        }
        if (views && Array.isArray(views.views)) {
            for (const row of views.views) {
                const day = String(row.timestamp || '').slice(0, 10);
                if (day) {
                    history.viewsByDay[day] = {
                        count: Number(row.count) || 0,
                        uniques: Number(row.uniques) || 0
                    };
                }
            }
        }
        history.updatedAt = new Date().toISOString();
        fs.mkdirSync(path.dirname(HISTORY_FILE), { recursive: true });
        fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2) + '\n', 'utf8');
    } catch (e) {}
}

function main() {
    const repo = ghApi(`repos/${REPO}`);
    if (repo.__error) {
        console.error('❌ Не удалось обратиться к GitHub API через `gh api`.');
        console.error('   Убедитесь, что GitHub CLI установлен и выполнен вход (`gh auth status`).');
        console.error('   Детали:', repo.__error);
        process.exit(1);
    }

    const clones = ghApi(`repos/${REPO}/traffic/clones`);
    const views = ghApi(`repos/${REPO}/traffic/views`);
    const referrers = ghApi(`repos/${REPO}/traffic/popular/referrers`);
    const releasesPerPage = SHOW_ALL ? 100 : 15;
    const releases = ghApi(`repos/${REPO}/releases?per_page=${releasesPerPage}`);

    const history = loadHistory();
    saveHistory(history, clones, views);

const EXTERNAL_LOCALES = [
    { code: 'zh-CN', label: 'zh-CN (简体中文)' },
    { code: 'zh-TW', label: 'zh-TW (繁體中文)' },
    { code: 'ja',    label: 'ja    (日本語)' },
    { code: 'ko',    label: 'ko    (한국어)' },
    { code: 'es',    label: 'es    (Español)' },
    { code: 'pt-BR', label: 'pt-BR (Português)' },
    { code: 'de',    label: 'de    (Deutsch)' },
    { code: 'fr',    label: 'fr    (Français)' },
    { code: 'uk',    label: 'uk    (Українська)' },
    { code: 'tr',    label: 'tr    (Türkçe)' }
];

function formatLiveDuration(hours) {
    if (!Number.isFinite(hours) || hours < 0) return '—';
    if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}м`;
    if (hours < 100) return `${hours.toFixed(1)}ч`;
    return `${Math.round(hours)}ч`;
}

function isLegacyRetryInflatedTag(tag) {
    const m = String(tag || '').match(/^v?(\d+)\.(\d+)\.(\d+)/);
    if (!m) return false;
    const major = Number(m[1]), minor = Number(m[2]), patch = Number(m[3]);
    const code = major * 10000 + minor * 100 + patch;
    // v3.4.1 .. v3.10.1 had nested skills/.../SKILL.md inside version.json.files (ENOENT retry loop on v2.2.8-v2.2.13)
    return code >= 30401 && code <= 31001;
}

    const nowMs = Date.now();
    const releaseRows = Array.isArray(releases)
        ? releases.map((r, idx) => {
              const assets = Array.isArray(r.assets) ? r.assets : [];
              const locAsset = assets.find((a) => a.name === 'localization_injected.js');
              const macAsset = assets.find((a) => a.name === 'mac_updater.cjs');
              const linuxAsset = assets.find((a) => a.name === 'uninstall.sh');
              const enAsset = assets.find((a) => a.name === 'en.json');
              const total = locAsset ? Number(locAsset.download_count) || 0 : 0;
              const hasMacAsset = !!macAsset;
              const mac = macAsset ? Number(macAsset.download_count) || 0 : 0;

              const pubMs = Date.parse(r.published_at || r.created_at || '') || 0;
              const newerRel = idx > 0 ? releases[idx - 1] : null;
              const nextPubMs = newerRel ? (Date.parse(newerRel.published_at || newerRel.created_at || '') || nowMs) : nowMs;
              const liveHours = pubMs > 0 ? Math.max(0, (nextPubMs - pubMs) / 3600000) : null;
              const updatesPerHour = liveHours !== null && liveHours >= 0.05 ? Number((total / liveHours).toFixed(1)) : null;

              const localeCounts = {};
              const rawValues = [];
              let hasLocaleAssets = false;
              let externalLangSum = 0;
              for (const loc of EXTERNAL_LOCALES) {
                  const a = assets.find((x) => x.name === `${loc.code}.json`);
                  if (a) {
                      hasLocaleAssets = true;
                      const cnt = Number(a.download_count) || 0;
                      localeCounts[loc.code] = cnt;
                      rawValues.push(cnt);
                      externalLangSum += cnt;
                  }
              }

              // GitHub mirror/archive bots download every release asset identically (+1/+2 per release).
              // Subtract min() across the 10 external locale packs to isolate real human locale pulls.
              const botBaseline = hasLocaleAssets && rawValues.length === EXTERNAL_LOCALES.length
                  ? Math.min(...rawValues)
                  : 0;
              const localeCountsNet = {};
              let externalLangNetSum = 0;
              if (hasLocaleAssets) {
                  for (const loc of EXTERNAL_LOCALES) {
                      const raw = localeCounts[loc.code] || 0;
                      const net = Math.max(0, raw - botBaseline);
                      localeCountsNet[loc.code] = net;
                      externalLangNetSum += net;
                  }
              }

              const hasEnMarker = hasLocaleAssets && !!enAsset;
              const enCountRaw = hasEnMarker ? (Number(enAsset.download_count) || 0) : null;
              const enCountNet = hasEnMarker ? Math.max(0, enCountRaw - botBaseline) : null;

              // Linux tracking via uninstall.sh Release Asset starts cleanly alongside locale assets (v3.9.0+)
              const hasLinuxTracking = hasLocaleAssets && !!linuxAsset;
              const linux = hasLinuxTracking ? Number(linuxAsset.download_count) || 0 : null;
              const win = hasMacAsset ? Math.max(0, total - mac - (linux || 0)) : null;
              const totalNet = Math.max(0, total - botBaseline);

              return {
                  tag: r.tag_name,
                  date: String(r.published_at || r.created_at || '').slice(0, 10),
                  publishedAt: r.published_at || r.created_at || null,
                  liveHours: liveHours !== null ? Number(liveHours.toFixed(2)) : null,
                  updatesPerHour,
                  totalUpdates: total,
                  totalUpdatesNet: totalNet,
                  windowsUpdates: win,
                  macosUpdates: hasMacAsset ? mac : null,
                  linuxUpdates: linux,
                  hasReleaseAsset: !!locAsset,
                  hasMacAsset,
                  hasLinuxTracking,
                  hasLocaleAssets,
                  hasEnMarker,
                  hasLegacyRetryInflation: isLegacyRetryInflatedTag(r.tag_name),
                  botBaseline,
                  enCountRaw,
                  enCountNet,
                  localeCounts: hasLocaleAssets ? localeCounts : null,
                  localeCountsNet: hasLocaleAssets ? localeCountsNet : null,
                  externalLangTotal: hasLocaleAssets ? externalLangSum : null,
                  externalLangNetTotal: hasLocaleAssets ? externalLangNetSum : null,
                  ruEnEstimated: hasLocaleAssets ? Math.max(0, totalNet - externalLangNetSum) : null,
                  ruNetEstimated: hasEnMarker ? Math.max(0, totalNet - externalLangNetSum - enCountNet) : null
              };
          })
        : [];

    const savedCloneDays = Object.keys(history.clonesByDay).sort();
    const totalArchivedClones = savedCloneDays.reduce((s, d) => s + (history.clonesByDay[d].count || 0), 0);
    const totalArchivedViews = Object.keys(history.viewsByDay).reduce((s, d) => s + (history.viewsByDay[d].count || 0), 0);

    if (JSON_MODE) {
        console.log(
            JSON.stringify(
                {
                    repo: {
                        fullName: repo.full_name,
                        stars: repo.stargazers_count,
                        forks: repo.forks_count,
                        openIssues: repo.open_issues_count,
                        createdAt: repo.created_at
                    },
                    releases: releaseRows,
                    traffic14d: {
                        clones: clones.__error ? null : clones,
                        views: views.__error ? null : views,
                        referrers: referrers.__error ? null : referrers
                    },
                    archivedDays: savedCloneDays.length,
                    historyFile: HISTORY_FILE
                },
                null,
                2
            )
        );
        return;
    }

    const latestTag = releaseRows[0] ? releaseRows[0].tag : '—';
    const createdDate = String(repo.created_at || '').slice(0, 10);

    console.log('');
    console.log('========================================================================');
    console.log(`  📊 Статистика ${REPO}`);
    console.log('========================================================================');
    console.log(
        `  ⭐ Звёзд: ${repo.stargazers_count}   🍴 Форков: ${repo.forks_count}   🏷️ Последний релиз: ${latestTag}   📅 Создан: ${createdDate}`
    );
    console.log('');

    console.log('--- 1. Регулярные обновления по версиям (GitHub Release Assets) --------');
    console.log(
        '  ' +
            padRight('Версия', 9) +
            ' | ' +
            padRight('Дата', 10) +
            ' | ' +
            padLeft('Жил', 6) +
            ' | ' +
            padLeft('Обновл.', 7) +
            ' | ' +
            padLeft('/ч', 5) +
            ' | ' +
            padLeft('Win', 5) +
            ' | ' +
            padLeft('Mac', 4) +
            ' | ' +
            padLeft('Lin', 3) +
            ' | Примечание'
    );
    console.log('  ' + '-'.repeat(80));

    let sawLegacyRetryNote = false;
    for (const row of releaseRows) {
        const winStr = row.windowsUpdates === null ? '—' : String(row.windowsUpdates);
        const macStr = row.macosUpdates === null ? '—' : String(row.macosUpdates);
        const linStr = row.linuxUpdates === null ? '—' : String(row.linuxUpdates);
        const liveStr = formatLiveDuration(row.liveHours);
        const rateStr = row.updatesPerHour === null ? '—' : row.updatesPerHour.toFixed(1);
        let note = '';
        if (!row.hasReleaseAsset) note = 'нет ассета';
        else if (!row.hasMacAsset) note = 'до v2.2.7 (raw)';
        else if (row.hasEnMarker) note = '12 яз. + en';
        else if (row.hasLocaleAssets) note = '12 яз. + Lin';
        if (row.hasLegacyRetryInflation) {
            note = note ? `${note}, v2.2*` : 'v2.2*';
            sawLegacyRetryNote = true;
        }
        console.log(
            '  ' +
                padRight(row.tag, 9) +
                ' | ' +
                padRight(row.date, 10) +
                ' | ' +
                padLeft(liveStr, 6) +
                ' | ' +
                padLeft(row.totalUpdates, 7) +
                ' | ' +
                padLeft(rateStr, 5) +
                ' | ' +
                padLeft(winStr, 5) +
                ' | ' +
                padLeft(macStr, 4) +
                ' | ' +
                padLeft(linStr, 3) +
                ' | ' +
                note
        );
    }
    console.log('');
    console.log('  ℹ️ OS-разбивка: macOS по mac_updater.cjs (с v2.2.8), Linux по uninstall.sh (с v3.9.0).');
    if (sawLegacyRetryNote) {
        console.log('  * v2.2*: в v3.4.1–v3.10.1 застрявшие v2.2.8–v2.2.13 давали повторные 30-мин ретраи (исправлено в v3.10.2).');
    }
    console.log('');

    const localeReleases = releaseRows.filter((r) => r.hasLocaleAssets);
    console.log('--- 2. Языки пользователей (net, без бот-шума и телеметрии) ------------');
    if (localeReleases.length === 0) {
        console.log('  ⏳ Появится автоматически после публикации релиза v3.9.0+ со словарями в Release Assets.');
    } else {
        const latestLoc = localeReleases[0];
        const sumNetByLang = {};
        const sumRawByLang = {};
        let totalNetAll = 0;
        let totalRawExtAll = 0;
        let totalNetExtAll = 0;
        let totalBotSubtracted = 0;
        let enReleasesCount = 0;
        let sumEnNet = 0;
        let sumEnRaw = 0;
        let sumRuNet = 0;
        let sumLegacyRuEn = 0;

        for (const loc of EXTERNAL_LOCALES) {
            sumNetByLang[loc.code] = 0;
            sumRawByLang[loc.code] = 0;
        }
        for (const r of localeReleases) {
            totalNetAll += r.totalUpdatesNet;
            totalRawExtAll += r.externalLangTotal || 0;
            totalNetExtAll += r.externalLangNetTotal || 0;
            totalBotSubtracted += r.botBaseline || 0;
            if (r.hasEnMarker) {
                enReleasesCount++;
                sumEnNet += r.enCountNet || 0;
                sumEnRaw += r.enCountRaw || 0;
                sumRuNet += r.ruNetEstimated || 0;
            } else {
                sumLegacyRuEn += r.ruEnEstimated || 0;
            }
            for (const loc of EXTERNAL_LOCALES) {
                sumRawByLang[loc.code] += (r.localeCounts && r.localeCounts[loc.code]) || 0;
                sumNetByLang[loc.code] += (r.localeCountsNet && r.localeCountsNet[loc.code]) || 0;
            }
        }

        const primaryRows = [];
        if (enReleasesCount > 0) {
            primaryRows.push({
                label: 'ru (встроенный)*',
                latest: latestLoc.hasEnMarker ? (latestLoc.ruNetEstimated || 0) : 0,
                total: sumRuNet,
                rawTotal: null
            });
            primaryRows.push({
                label: 'en (English)',
                latest: latestLoc.hasEnMarker ? (latestLoc.enCountNet || 0) : 0,
                total: sumEnNet,
                rawTotal: sumEnRaw
            });
            if (sumLegacyRuEn > 0) {
                primaryRows.push({
                    label: 'ru+en (до v3.10.2)',
                    latest: latestLoc.hasEnMarker ? 0 : (latestLoc.ruEnEstimated || 0),
                    total: sumLegacyRuEn,
                    rawTotal: null
                });
            }
        } else {
            primaryRows.push({
                label: 'ru+en (встроенные)',
                latest: latestLoc.ruEnEstimated || 0,
                total: Math.max(0, totalNetAll - totalNetExtAll),
                rawTotal: null
            });
        }

        const extRows = EXTERNAL_LOCALES.map((loc) => ({
            label: loc.label,
            latest: (latestLoc.localeCountsNet && latestLoc.localeCountsNet[loc.code]) || 0,
            total: sumNetByLang[loc.code],
            rawTotal: sumRawByLang[loc.code]
        })).sort((a, b) => b.total - a.total || b.rawTotal - a.rawTotal);

        const langRows = [...primaryRows, ...extRows];
        const maxLangVal = Math.max(1, ...langRows.map((x) => x.total));
        const denomAll = Math.max(1, totalNetAll);

        console.log(
            `  Релизов: ${localeReleases.length} (последний: ${latestLoc.tag}, net=${latestLoc.totalUpdatesNet}, бот-база: -${latestLoc.botBaseline}/ассет)`
        );
        console.log(
            '  ' +
                padRight('Язык', 20) +
                ' | ' +
                padLeft(latestLoc.tag, 8) +
                ' | ' +
                padLeft('Net', 6) +
                ' | ' +
                padLeft('Raw', 5) +
                ' | ' +
                padLeft('Доля', 6) +
                ' | График'
        );
        console.log('  ' + '-'.repeat(76));
        for (const lr of langRows) {
            const pct = totalNetAll > 0 ? ((lr.total / denomAll) * 100).toFixed(1) + '%' : '0.0%';
            const rawStr = lr.rawTotal === null ? '—' : String(lr.rawTotal);
            console.log(
                '  ' +
                    padRight(lr.label, 20) +
                    ' | ' +
                    padLeft(lr.latest, 8) +
                    ' | ' +
                    padLeft(lr.total, 6) +
                    ' | ' +
                    padLeft(rawStr, 5) +
                    ' | ' +
                    padLeft(pct, 6) +
                    ' | ' +
                    makeBar(lr.total, maxLangVal, 16)
            );
        }
        console.log(
            `  ℹ️ Вычтен шум ботов/зеркал: min() по 10 внешним словарям (всего -${totalBotSubtracted} на каждый ассет; raw внешних=${totalRawExtAll} → net=${totalNetExtAll}).`
        );
        if (enReleasesCount > 0) {
            console.log('  * Активный учёт en.json и 10 локалей срабатывает на клиентах, обновляющихся УЖЕ с v3.10.2+ (полный срез — с v3.10.3).');
        }
    }
    console.log('');

    console.log('--- 3. Трафик и клоны за последние 14 дней (GitHub Traffic API) --------');
    if (clones.__error || views.__error) {
        console.log('  ⚠️ Не удалось получить Traffic API (нужны права владельца/push):');
        if (clones.__error) console.log('     clones:', clones.__error);
        if (views.__error) console.log('     views:', views.__error);
    } else {
        console.log(
            `  📦 Клоны (14д): ${clones.count} всего / ${clones.uniques} уникальных клонеров`
        );
        console.log(
            `  👀 Просмотры (14д): ${views.count} всего / ${views.uniques} уникальных посетителей`
        );
        if (savedCloneDays.length > 14) {
            console.log(
                `  🗂️ Локальный архив (${savedCloneDays[0]} .. ${savedCloneDays[savedCloneDays.length - 1]}, ${savedCloneDays.length} дн.): ${totalArchivedClones} клонов, ${totalArchivedViews} просмотров`
            );
        }
        console.log('');

        const viewsMap = new Map();
        for (const v of views.views || []) {
            viewsMap.set(String(v.timestamp || '').slice(0, 10), v);
        }
        const cloneRows = clones.clones || [];
        const maxUniques = Math.max(1, ...cloneRows.map((c) => Number(c.uniques) || 0));

        console.log(
            '  ' +
                padRight('Дата', 10) +
                ' | ' +
                padLeft('Уник.клоны', 10) +
                ' | ' +
                padLeft('Клоны', 6) +
                ' | ' +
                padLeft('Уник.просм', 10) +
                ' | График уник. клонеров'
        );
        console.log('  ' + '-'.repeat(68));
        for (const c of cloneRows) {
            const day = String(c.timestamp || '').slice(0, 10);
            const v = viewsMap.get(day) || { uniques: 0 };
            console.log(
                '  ' +
                    padRight(day, 10) +
                    ' | ' +
                    padLeft(c.uniques, 10) +
                    ' | ' +
                    padLeft(c.count, 6) +
                    ' | ' +
                    padLeft(v.uniques, 10) +
                    ' | ' +
                    makeBar(c.uniques, maxUniques, 20)
            );
        }
    }

    if (Array.isArray(referrers) && referrers.length > 0) {
        console.log('');
        console.log('--- 4. Источники переходов (14 дней) -----------------------------------');
        for (const ref of referrers) {
            console.log(
                '  ' +
                    padRight(ref.referrer, 22) +
                    padLeft(ref.uniques, 5) +
                    ' уников  (' +
                    ref.count +
                    ' просмотров)'
            );
        }
    }

    console.log('');
    console.log(`  💾 Архив сохранён в: ${HISTORY_FILE}`);
    console.log('');
}

main();
