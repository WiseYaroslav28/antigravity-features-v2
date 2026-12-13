function initLanguageSwitcher() {
    const existingWrapper = document.getElementById('antigravity-topbar-controls');
    if (existingWrapper) existingWrapper.remove();
    const existingBackdrop = document.getElementById('antigravity-popup-backdrop');
    if (existingBackdrop) existingBackdrop.remove();
    const existingLangDrop = document.getElementById('agy-lang-dropdown');
    if (existingLangDrop) existingLangDrop.remove();
    const existingTourBackdrop = document.getElementById('agy-tour-backdrop');
    if (existingTourBackdrop) existingTourBackdrop.remove();
    const existingTourCard = document.getElementById('agy-tour-card');
    if (existingTourCard) existingTourCard.remove();
    const existingSwitcher = document.getElementById('antigravity-lang-switcher');
    if (existingSwitcher) existingSwitcher.remove();
    const existingStyle = document.getElementById('antigravity-lang-switcher-style');
    if (existingStyle) existingStyle.remove();
    if (window.__antigravity_status_interval) {
        clearInterval(window.__antigravity_status_interval);
        window.__antigravity_status_interval = null;
    }
    if (window.__antigravity_remote_check_interval) {
        clearInterval(window.__antigravity_remote_check_interval);
        window.__antigravity_remote_check_interval = null;
    }

    const FALLBACK_VERSION = AGY_TOOLKIT_VERSION;
    const DEFAULT_CHANGELOG_V300 = (typeof AGY_DEFAULT_CHANGELOG === 'string' && AGY_DEFAULT_CHANGELOG) ? AGY_DEFAULT_CHANGELOG : '';
    const isFreshFallbackBump = !window.__antigravity_local_version || compareSemverClient(FALLBACK_VERSION, window.__antigravity_local_version) >= 0;
    if (!window.__antigravity_local_version || compareSemverClient(FALLBACK_VERSION, window.__antigravity_local_version) > 0) {
        window.__antigravity_local_version = FALLBACK_VERSION;
    }
    let currentLocalVersion = window.__antigravity_local_version;
    if (!window.__antigravity_remote_version || compareSemverClient(currentLocalVersion, window.__antigravity_remote_version) >= 0 || (isFreshFallbackBump && !String(window.__antigravity_remote_changelog || '').includes('v' + FALLBACK_VERSION))) {
        window.__antigravity_remote_version = currentLocalVersion;
        if (DEFAULT_CHANGELOG_V300) {
            window.__antigravity_remote_changelog = DEFAULT_CHANGELOG_V300;
        }
    }
    let latestGithubVersion = window.__antigravity_remote_version;
    let latestGithubChangelog = window.__antigravity_remote_changelog || DEFAULT_CHANGELOG_V300;
    let isUpdatePending = false;
    let isHotUpdated = false;
    let hasRemoteUpdate = false;
    let isBusyUpdating = false;
    let lastCheckedTimeStr = '';
    let activeTab = 'chat'; // 'chat' | 'search' | 'ai' | 'updates'
    let autoUpdateEditedInSession = false;
    let updateChannelEditedInSession = false;
    const readPersistedUpdatePref = (lsKey, nativeCookieKey) => {
        try {
            const v = localStorage.getItem(lsKey);
            if (v != null && v !== '') return v;
        } catch (e) {}
        try {
            if (typeof readAgyNativeStorageKey === 'function') {
                const nv = readAgyNativeStorageKey(nativeCookieKey);
                if (nv != null && nv !== '') {
                    try { localStorage.setItem(lsKey, nv); } catch (e) {}
                    return nv;
                }
            }
        } catch (e) {}
        try {
            if (typeof readAgyCookie === 'function') {
                const cv = readAgyCookie(nativeCookieKey);
                if (cv != null && cv !== '') {
                    try { localStorage.setItem(lsKey, cv); } catch (e) {}
                    return cv;
                }
            }
        } catch (e) {}
        return null;
    };
    const persistAutoUpdateLocal = (enabled, opts) => {
        const val = enabled ? 'true' : 'false';
        try { localStorage.setItem('antigravity_auto_update', val); } catch (e) {}
        try { if (typeof writeAgyCookie === 'function') writeAgyCookie('agy_auto_update', val); } catch (e) {}
        if (!(opts && opts.skipNativeSync)) {
            try { if (typeof writeAgyNativeStorage === 'function') writeAgyNativeStorage({ agy_auto_update: val }); } catch (e) {}
        }
    };
    const persistUpdateChannelLocal = (ch, opts) => {
        const val = ch === 'beta' ? 'beta' : 'stable';
        try { localStorage.setItem('antigravity_update_channel', val); } catch (e) {}
        try { if (typeof writeAgyCookie === 'function') writeAgyCookie('agy_update_channel', val); } catch (e) {}
        if (!(opts && opts.skipNativeSync)) {
            try { if (typeof writeAgyNativeStorage === 'function') writeAgyNativeStorage({ agy_update_channel: val }); } catch (e) {}
        }
    };
    let autoUpdateEnabled = true;
    {
        const savedAutoUpd = readPersistedUpdatePref('antigravity_auto_update', 'agy_auto_update');
        if (savedAutoUpd === 'false' || savedAutoUpd === '0') autoUpdateEnabled = false;
    }
    let updateChannel = 'stable';
    {
        if (readPersistedUpdatePref('antigravity_update_channel', 'agy_update_channel') === 'beta') updateChannel = 'beta';
    }
    window.__agy_apply_hydrated_update_prefs = (nativeAutoUpd, nativeCh) => {
        let changed = false;
        if (!autoUpdateEditedInSession && (nativeAutoUpd === 'true' || nativeAutoUpd === 'false' || nativeAutoUpd === '1' || nativeAutoUpd === '0')) {
            let pending = false;
            try { pending = localStorage.getItem('antigravity_auto_update_pending_sync') === '1'; } catch (e) {}
            if (!pending) {
                const nextAuto = !(nativeAutoUpd === 'false' || nativeAutoUpd === '0');
                if (autoUpdateEnabled !== nextAuto) {
                    autoUpdateEnabled = nextAuto;
                    changed = true;
                }
                persistAutoUpdateLocal(autoUpdateEnabled, { skipNativeSync: true });
            }
        }
        if (!updateChannelEditedInSession && (nativeCh === 'beta' || nativeCh === 'stable')) {
            let pending = false;
            try { pending = localStorage.getItem('antigravity_update_channel_pending_sync') === '1'; } catch (e) {}
            if (!pending) {
                if (updateChannel !== nativeCh) {
                    updateChannel = nativeCh;
                    changed = true;
                }
                persistUpdateChannelLocal(updateChannel, { skipNativeSync: true });
            }
        }
        if (changed) {
            try { renderAutoUpdateToggle(); } catch (e) {}
            try { renderVersionState(); } catch (e) {}
        }
    };

    const AGY_BETA_CH_I18N = {
        en: { lbl: 'Beta updates (early access)', hint: 'Off = stable releases only · On = intermediate beta builds' },
        ru: { lbl: 'Бета-обновления (ранний доступ)', hint: 'Выкл = только стабильные · Вкл = все промежуточные бета-сборки' },
        uk: { lbl: 'Бета-оновлення (ранній доступ)', hint: 'Вимк = лише стабільні · Увімк = проміжні бета-збірки' },
        de: { lbl: 'Beta-Updates (Early Access)', hint: 'Aus = nur stabile Releases · Ein = alle Beta-Builds' },
        es: { lbl: 'Actualizaciones beta (acceso anticipado)', hint: 'Off = solo estables · On = compilaciones beta intermedias' },
        fr: { lbl: 'Mises à jour bêta (accès anticipé)', hint: 'Off = stables uniquement · On = versions bêta intermédiaires' },
        'pt-BR': { lbl: 'Atualizações beta (acesso antecipado)', hint: 'Off = apenas estáveis · On = versões beta intermediárias' },
        tr: { lbl: 'Beta güncellemeleri (erken erişim)', hint: 'Kapalı = yalnızca kararlı · Açık = ara beta sürümleri' },
        'zh-CN': { lbl: 'Beta 测试版更新（抢先体验）', hint: '关 = 仅稳定版 · 开 = 接收所有中间测试版' },
        'zh-TW': { lbl: 'Beta 測試版更新（搶先體驗）', hint: '關 = 僅穩定版 · 開 = 接收所有測試版' },
        ja: { lbl: 'ベータ更新（早期アクセス）', hint: 'オフ = 安定版のみ · オン = 中間ベータ版も受信' },
        ko: { lbl: '베타 업데이트 (얼리 액세스)', hint: '끄기 = 안정 버전만 · 켜기 = 중간 베타 빌드 포함' }
    };
    function betaChText(key) {
        const raw = (typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en') || 'en';
        const d = AGY_BETA_CH_I18N[raw] || AGY_BETA_CH_I18N[raw.split('-')[0]] || AGY_BETA_CH_I18N.en;
        return d[key] || AGY_BETA_CH_I18N.en[key] || '';
    }

    const AGY_DIAG_I18N = {
        en: {
            title: 'Self-Diagnostics',
            sub: '6 live checks · 1-click repair & anonymized bug report',
            ok: 'All systems healthy',
            warn: 'Warnings found',
            err: 'Issue detected',
            run: 'Check now',
            running: 'Checking…',
            repair: 'Fix / Restart',
            repairing: 'Repairing…',
            repairDone: '✓ Repair finished',
            report: 'Report bug',
            privacy: 'Anonymized: 0 API keys, 0 chat content, 0 local usernames or paths.',
            notePh: 'Optional: what stopped working…',
            sendDirect: 'Send directly',
            sending: 'Sending…',
            sentOk: '✓ Report #{id} sent — thank you!',
            workerNotReady: 'Direct server not connected yet — use GitHub Issue or Copy.',
            openGithub: 'GitHub Issue ↗',
            copyReport: 'Copy report',
            copied: '✓ Anonymized report copied',
            topbarErrTip: '⚠ Subsystem error detected — click for Self-Diagnostics',
            offlineSum: 'Local daemon (:39228) is not responding',
            offlineDet: 'Try reloading the window (Ctrl+R) or clicking Fix / Restart.',
            chk_daemons: 'Background daemons',
            chk_sqlite: 'Memory database (SQLite)',
            chk_ide_integration: 'IDE hooks & integration',
            chk_ai_providers: 'AI models, keys & limits',
            chk_search_index: 'Search & vector index',
            chk_recent_logs: 'Recent error logs',
        },
        ru: {
            title: 'Самодиагностика',
            sub: '6 проверок систем · починка в 1 клик и обезличенный отчёт',
            ok: 'Всё работает штатно',
            warn: 'Есть предупреждения',
            err: 'Обнаружен сбой',
            run: 'Проверить',
            running: 'Проверяю…',
            repair: 'Починить / Перезапустить',
            repairing: 'Чиню…',
            repairDone: '✓ Починка выполнена',
            report: 'Сообщить об ошибке',
            privacy: 'Обезличенный отчёт: 0 ключей API, 0 текстов чатов, 0 имён папок и логинов.',
            notePh: 'Необязательно: что именно перестало работать…',
            sendDirect: 'Отправить напрямую',
            sending: 'Отправляю…',
            sentOk: '✓ Отчёт #{id} отправлен — спасибо!',
            workerNotReady: 'Прямой сервер пока не подключён — откройте GitHub Issue или скопируйте отчёт.',
            openGithub: 'GitHub Issue ↗',
            copyReport: 'Копировать отчёт',
            copied: '✓ Обезличенный отчёт скопирован',
            topbarErrTip: '⚠ Обнаружен сбой — нажмите для самодиагностики',
            offlineSum: 'Локальная служба (:39228) не отвечает',
            offlineDet: 'Попробуйте Ctrl+R или нажмите «Починить / Перезапустить».',
            chk_daemons: 'Фоновые службы',
            chk_sqlite: 'База памяти (SQLite)',
            chk_ide_integration: 'Интеграция и хуки IDE',
            chk_ai_providers: 'Модели ИИ, ключи и лимиты',
            chk_search_index: 'Индекс поиска',
            chk_recent_logs: 'Журнал последних ошибок',
        },
        uk: {
            title: 'Самодіагностика', sub: '6 перевірок · лагодження в 1 клік і знеособлений звіт',
            ok: 'Усе працює штатно', warn: 'Є попередження', err: 'Виявлено збій',
            run: 'Перевірити', running: 'Перевіряю…', repair: 'Полагодити / Перезапустити', repairing: 'Лагоджу…', repairDone: '✓ Лагодження завершено',
            report: 'Повідомити про помилку', privacy: 'Знеособлено: 0 API-ключів, 0 текстів чатів, 0 шляхів і логінів.',
            notePh: 'Необов’язково: що саме перестало працювати…', sendDirect: 'Надіслати напряму', sending: 'Надсилаю…',
            sentOk: '✓ Звіт #{id} надіслано!', workerNotReady: 'Прямий сервер ще не підключено — використайте GitHub Issue або Копіювати.',
            openGithub: 'GitHub Issue ↗', copyReport: 'Копіювати звіт', copied: '✓ Звіт скопійовано',
            topbarErrTip: '⚠ Виявлено збій — натисніть для діагностики',
            offlineSum: 'Локальна служба (:39228) не відповідає', offlineDet: 'Натисніть Ctrl+R або «Полагодити».',
            chk_daemons: 'Фонові служби', chk_sqlite: 'База пам’яті (SQLite)', chk_ide_integration: 'Інтеграція та хуки IDE',
            chk_ai_providers: 'Моделі ШІ, ключі та ліміти', chk_search_index: 'Індекс пошуку', chk_recent_logs: 'Журнал останніх помилок',
        },
        de: {
            title: 'Selbstdiagnose', sub: '6 Live-Checks · 1-Klick-Reparatur & anonymer Bericht',
            ok: 'Alle Systeme OK', warn: 'Warnungen', err: 'Problem erkannt',
            run: 'Prüfen', running: 'Prüfe…', repair: 'Reparieren / Neustarten', repairing: 'Repariere…', repairDone: '✓ Reparatur fertig',
            report: 'Fehler melden', privacy: 'Anonymisiert: 0 API-Keys, 0 Chat-Texte, 0 lokale Pfade.',
            notePh: 'Optional: Was funktioniert nicht…', sendDirect: 'Direkt senden', sending: 'Sende…',
            sentOk: '✓ Bericht #{id} gesendet!', workerNotReady: 'Direktserver nicht verbunden — GitHub Issue oder Kopieren nutzen.',
            openGithub: 'GitHub Issue ↗', copyReport: 'Kopieren', copied: '✓ Bericht kopiert',
            topbarErrTip: '⚠ Problem erkannt — für Selbstdiagnose klicken',
            offlineSum: 'Lokaler Dienst (:39228) antwortet nicht', offlineDet: 'Strg+R drücken oder Reparieren klicken.',
            chk_daemons: 'Hintergrunddienste', chk_sqlite: 'Datenbank (SQLite)', chk_ide_integration: 'IDE-Hooks & Integration',
            chk_ai_providers: 'KI-Modelle & Keys', chk_search_index: 'Suchindex', chk_recent_logs: 'Fehlerprotokolle',
        },
        es: {
            title: 'Autodiagnóstico', sub: '6 comprobaciones · reparación en 1 clic e informe anónimo',
            ok: 'Todo funciona bien', warn: 'Advertencias', err: 'Problema detectado',
            run: 'Comprobar', running: 'Comprobando…', repair: 'Reparar / Reiniciar', repairing: 'Reparando…', repairDone: '✓ Reparación lista',
            report: 'Reportar error', privacy: 'Anónimo: 0 claves API, 0 textos de chat, 0 rutas locales.',
            notePh: 'Opcional: qué dejó de funcionar…', sendDirect: 'Enviar directo', sending: 'Enviando…',
            sentOk: '✓ Informe #{id} enviado', workerNotReady: 'Servidor directo no conectado — usa GitHub Issue o Copiar.',
            openGithub: 'GitHub Issue ↗', copyReport: 'Copiar informe', copied: '✓ Informe copiado',
            topbarErrTip: '⚠ Error detectado — clic para Autodiagnóstico',
            offlineSum: 'Servicio local (:39228) sin respuesta', offlineDet: 'Pulsa Ctrl+R o Reparar.',
            chk_daemons: 'Servicios en segundo plano', chk_sqlite: 'Base de datos (SQLite)', chk_ide_integration: 'Hooks e integración IDE',
            chk_ai_providers: 'Modelos IA y claves', chk_search_index: 'Índice de búsqueda', chk_recent_logs: 'Errores recientes',
        },
        fr: {
            title: 'Autodiagnostic', sub: '6 vérifications · réparation en 1 clic et rapport anonyme',
            ok: 'Tout fonctionne', warn: 'Avertissements', err: 'Problème détecté',
            run: 'Vérifier', running: 'Vérification…', repair: 'Réparer / Redémarrer', repairing: 'Réparation…', repairDone: '✓ Réparation terminée',
            report: 'Signaler un bug', privacy: 'Anonyme : 0 clé API, 0 texte de chat, 0 chemin local.',
            notePh: 'Optionnel : décrivez le problème…', sendDirect: 'Envoyer direct', sending: 'Envoi…',
            sentOk: '✓ Rapport #{id} envoyé', workerNotReady: 'Serveur direct non connecté — utilisez GitHub Issue ou Copier.',
            openGithub: 'GitHub Issue ↗', copyReport: 'Copier le rapport', copied: '✓ Rapport copié',
            topbarErrTip: '⚠ Problème détecté — cliquez pour l’autodiagnostic',
            offlineSum: 'Service local (:39228) inaccessible', offlineDet: 'Essayez Ctrl+R ou Réparer.',
            chk_daemons: 'Services locaux', chk_sqlite: 'Base mémoire (SQLite)', chk_ide_integration: 'Hooks et intégration IDE',
            chk_ai_providers: 'Modèles IA et clés', chk_search_index: 'Index de recherche', chk_recent_logs: 'Erreurs récentes',
        },
        'pt-BR': {
            title: 'Autodiagnóstico', sub: '6 verificações · reparo em 1 clique e relatório anônimo',
            ok: 'Tudo funcionando', warn: 'Avisos', err: 'Problema detectado',
            run: 'Verificar', running: 'Verificando…', repair: 'Corrigir / Reiniciar', repairing: 'Corrigindo…', repairDone: '✓ Reparo concluído',
            report: 'Relatar erro', privacy: 'Anônimo: 0 chaves API, 0 conversas, 0 caminhos locais.',
            notePh: 'Opcional: o que parou de funcionar…', sendDirect: 'Enviar direto', sending: 'Enviando…',
            sentOk: '✓ Relatório #{id} enviado', workerNotReady: 'Servidor direto não conectado — use GitHub Issue ou Copiar.',
            openGithub: 'GitHub Issue ↗', copyReport: 'Copiar relatório', copied: '✓ Relatório copiado',
            topbarErrTip: '⚠ Problema detectado — clique para Autodiagnóstico',
            offlineSum: 'Serviço local (:39228) sem resposta', offlineDet: 'Pressione Ctrl+R ou clique em Corrigir.',
            chk_daemons: 'Serviços locais', chk_sqlite: 'Banco de memória (SQLite)', chk_ide_integration: 'Hooks e integração IDE',
            chk_ai_providers: 'Modelos IA e chaves', chk_search_index: 'Índice de busca', chk_recent_logs: 'Erros recentes',
        },
        tr: {
            title: 'Öz Tanılama', sub: '6 kontrol · tek tıkla onarım ve anonim hata raporu',
            ok: 'Her şey yolunda', warn: 'Uyarılar', err: 'Sorun algılandı',
            run: 'Kontrol et', running: 'Kontrol…', repair: 'Onar / Yeniden başlat', repairing: 'Onarılıyor…', repairDone: '✓ Onarım tamamlandı',
            report: 'Hata bildir', privacy: 'Anonim: 0 API anahtarı, 0 sohbet metni, 0 yerel yol.',
            notePh: 'İsteğe bağlı: ne çalışmıyor…', sendDirect: 'Doğrudan gönder', sending: 'Gönderiliyor…',
            sentOk: '✓ Rapor #{id} gönderildi', workerNotReady: 'Doğrudan sunucu bağlı değil — GitHub Issue veya Kopyala kullanın.',
            openGithub: 'GitHub Issue ↗', copyReport: 'Raporu kopyala', copied: '✓ Rapor kopyalandı',
            topbarErrTip: '⚠ Sorun algılandı — Öz Tanılama için tıklayın',
            offlineSum: 'Yerel servis (:39228) yanıt vermiyor', offlineDet: 'Ctrl+R yapın veya Onar’a tıklayın.',
            chk_daemons: 'Arka plan servisleri', chk_sqlite: 'Bellek veritabanı (SQLite)', chk_ide_integration: 'IDE kancaları',
            chk_ai_providers: 'YZ modelleri ve anahtarlar', chk_search_index: 'Arama dizini', chk_recent_logs: 'Son hatalar',
        },
        'zh-CN': {
            title: '自检诊断', sub: '6 项实时检查 · 一键修复与匿名错误报告',
            ok: '全部运行正常', warn: '发现警告', err: '检测到异常',
            run: '立即检查', running: '检查中…', repair: '修复 / 重启', repairing: '修复中…', repairDone: '✓ 修复完成',
            report: '报告错误', privacy: '匿名报告：0 API 密钥、0 聊天内容、0 本地路径。',
            notePh: '可选：描述哪里停止工作…', sendDirect: '直接发送', sending: '发送中…',
            sentOk: '✓ 报告 #{id} 已发送', workerNotReady: '直连服务器未连接，请用 GitHub Issue 或复制。',
            openGithub: 'GitHub Issue ↗', copyReport: '复制报告', copied: '✓ 已复制匿名报告',
            topbarErrTip: '⚠ 检测到异常 — 点击打开自检诊断',
            offlineSum: '本地服务 (:39228) 无响应', offlineDet: '请按 Ctrl+R 或点击修复。',
            chk_daemons: '后台服务', chk_sqlite: '记忆数据库 (SQLite)', chk_ide_integration: 'IDE 钩子与集成',
            chk_ai_providers: 'AI 模型与密钥', chk_search_index: '搜索索引', chk_recent_logs: '近期错误日志',
        },
        'zh-TW': {
            title: '自我診斷', sub: '6 項即時檢查 · 一鍵修復與匿名回報',
            ok: '全部運作正常', warn: '發現警告', err: '偵測到異常',
            run: '立即檢查', running: '檢查中…', repair: '修復 / 重啟', repairing: '修復中…', repairDone: '✓ 修復完成',
            report: '回報錯誤', privacy: '匿名報告：0 API 金鑰、0 對話內容、0 本機路徑。',
            notePh: '選填：描述哪裡無法運作…', sendDirect: '直接傳送', sending: '傳送中…',
            sentOk: '✓ 報告 #{id} 已傳送', workerNotReady: '直連伺服器尚未連線，請用 GitHub Issue 或複製。',
            openGithub: 'GitHub Issue ↗', copyReport: '複製報告', copied: '✓ 已複製報告',
            topbarErrTip: '⚠ 偵測到異常 — 點擊開啟自我診斷',
            offlineSum: '本機服務 (:39228) 無回應', offlineDet: '請按 Ctrl+R 或點擊修復。',
            chk_daemons: '背景服務', chk_sqlite: '記憶資料庫 (SQLite)', chk_ide_integration: 'IDE 掛鉤與整合',
            chk_ai_providers: 'AI 模型與金鑰', chk_search_index: '搜尋索引', chk_recent_logs: '近期錯誤日誌',
        },
        ja: {
            title: '自己診断', sub: '6 項目の状態チェック・ワンクリック修復・匿名報告',
            ok: 'すべて正常', warn: '警告あり', err: '問題を検出',
            run: '再チェック', running: '診断中…', repair: '修復 / 再起動', repairing: '修復中…', repairDone: '✓ 修復完了',
            report: 'エラー報告', privacy: '匿名：APIキー0件、チャット本文0件、ローカルパス0件。',
            notePh: '任意：何が動かなくなったか…', sendDirect: '直接送信', sending: '送信中…',
            sentOk: '✓ レポート #{id} を送信しました', workerNotReady: '直接送信サーバー未接続のため GitHub Issue またはコピーをご利用ください。',
            openGithub: 'GitHub Issue ↗', copyReport: 'コピー', copied: '✓ レポートをコピーしました',
            topbarErrTip: '⚠ 問題を検出 — クリックして自己診断を開く',
            offlineSum: 'ローカルサービス (:39228) が応答しません', offlineDet: 'Ctrl+R または修復をお試しください。',
            chk_daemons: 'バックグラウンドサービス', chk_sqlite: 'メモリDB (SQLite)', chk_ide_integration: 'IDE フック連携',
            chk_ai_providers: 'AI モデル・キー', chk_search_index: '検索インデックス', chk_recent_logs: '最近のエラーログ',
        },
        ko: {
            title: '자가 진단', sub: '6개 항목 점검 · 원클릭 복구 및 익명 오류 제보',
            ok: '모두 정상', warn: '경고 발견', err: '오류 감지',
            run: '지금 검사', running: '검사 중…', repair: '복구 / 재시작', repairing: '복구 중…', repairDone: '✓ 복구 완료',
            report: '오류 제보', privacy: '익명: API 키 0개, 채팅 내용 0개, 로컬 경로 0개.',
            notePh: '선택 사항: 멈춘 기능을 적어주세요…', sendDirect: '바로 전송', sending: '전송 중…',
            sentOk: '✓ 리포트 #{id} 전송 완료', workerNotReady: '직접 서버가 아직 연결되지 않았습니다 — GitHub Issue 또는 복사 사용.',
            openGithub: 'GitHub Issue ↗', copyReport: '리포트 복사', copied: '✓ 리포트 복사됨',
            topbarErrTip: '⚠ 오류 감지됨 — 클릭하여 자가 진단 열기',
            offlineSum: '로컬 데몬 (:39228) 응답 없음', offlineDet: 'Ctrl+R 또는 복구를 시도해 주세요.',
            chk_daemons: '백그라운드 데몬', chk_sqlite: '메모리 DB (SQLite)', chk_ide_integration: 'IDE 훅 연동',
            chk_ai_providers: 'AI 모델 및 키', chk_search_index: '검색 인덱스', chk_recent_logs: '최근 오류 로그',
        },
    };
    function diagText(key, vars) {
        const raw = (typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en') || 'en';
        const d = AGY_DIAG_I18N[raw] || AGY_DIAG_I18N[raw.split('-')[0]] || AGY_DIAG_I18N.en;
        let s = d[key] || AGY_DIAG_I18N.en[key] || key;
        if (vars && typeof vars === 'object') {
            for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v ?? ''));
        }
        return s;
    }
    let diagData = null;
    let diagOverall = 'ok';
    let diagExpanded = false;
    let diagReportOpen = false;
    let diagBusy = false;
    let diagReportBundle = null;
    let statusFailStreak = 0;

    const AGY_CM_IDE_I18N = {
        en: {
            secTitle: 'CrossMem in Codex & Claude',
            secHint: 'Install shared memory, <50ms search, Bookmarks & 5h/1w Quota HUD in 1 click (zero binary patching).',
            starShort: 'Star CrossMem',
            install: 'Install',
            resync: 'Update',
            connect: 'Connect',
            shortcutBtn: 'Shortcut',
            launchBtn: 'Launch',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ "Codex (CrossMem)" shortcut ready',
            codexConnectedNoSc: '✓ MCP + $crossmem · click Shortcut for native topbar & 5h/1w HUD',
            codexDetected: 'Detected — installs MCP, $crossmem & separate "Codex (CrossMem)" shortcut',
            claudeConnected: '✓ Connected (MCP + /crossmem command)',
            claudeDetected: 'Detected — installs MCP + /crossmem skill',
            agyConnected: '✓ Connected (MCP + shared ~/.crossmem/memory.db)',
            detectedSimple: 'Detected — click Connect',
            notFound: 'Not detected on this PC',
            doneCodexSc: '✓ Codex ready! Separate "Codex (CrossMem)" shortcut created on Desktop & Start Menu.',
            doneCodex: '✓ Codex connected! Restart Codex and type $crossmem (or run launch codex).',
            doneClaude: '✓ Claude connected! Restart Claude once and type /crossmem.',
            doneCodexPp: '✓ CrossMem extension installed into Codex++!',
            doneShortcut: '✓ Shortcut "Codex (CrossMem)" created (Desktop & Start Menu). Original Codex shortcut untouched.',
            guideToggle: 'Quick guide for Codex & Claude',
            guideCodexWin: 'Codex Desktop: launches via separate "Codex (CrossMem)" shortcut (Desktop / Start Menu) — opens your official Codex (same chats & account) with the 1-in-1 header (Search, Memory, Bookmarks, Context %) and bottom 5h/1w Quota HUD. Original Codex shortcut is untouched ($crossmem still works via MCP).',
            guideCodexMac: 'Codex Desktop (macOS): run the launch command below for the 1-in-1 topbar + 5h/1w Quota HUD, or use $crossmem inside regular Codex.',
            guideClaude: 'Claude Desktop / Code: restart Claude once, then type /crossmem or ask "open CrossMem". API keys & memory (~/.crossmem/) are shared automatically.',
            copyCmd: 'Copy CLI install',
            copied: '✓ Copied!',
            starCta: 'Star CrossMem on GitHub'
        },
        ru: {
            secTitle: 'CrossMem для Codex и Claude',
            secHint: 'Установка общей памяти, поиска <50 мс, закладок и шкалы квот 5h/1w в 1 клик (0 патчинга файлов IDE).',
            starShort: 'Звезда CrossMem',
            install: 'Установить',
            resync: 'Обновить',
            connect: 'Подключить',
            shortcutBtn: 'Ярлык',
            launchBtn: 'Открыть',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ Ярлык «Codex (CrossMem)» готов',
            codexConnectedNoSc: '✓ MCP + $crossmem · нажмите «Ярлык» для шапки и квот 5h/1w',
            codexDetected: 'Найден на ПК — поставит MCP, $crossmem и отдельный ярлык «Codex (CrossMem)»',
            claudeConnected: '✓ Подключено (MCP + команда /crossmem)',
            claudeDetected: 'Найден на ПК — поставит MCP + скилл /crossmem',
            agyConnected: '✓ Подключено (MCP + общая база ~/.crossmem/memory.db)',
            detectedSimple: 'Найден на ПК — нажмите «Подключить»',
            notFound: 'Не найден на ПК',
            doneCodexSc: '✓ Готово для Codex! Создан отдельный ярлык «Codex (CrossMem)» (Рабочий стол и «Пуск»).',
            doneCodex: '✓ Codex подключён! Перезапустите Codex и используйте $crossmem.',
            doneClaude: '✓ Claude подключён! Перезапустите Claude один раз и введите /crossmem.',
            doneCodexPp: '✓ Расширение CrossMem установлено в Codex++!',
            doneShortcut: '✓ Ярлык «Codex (CrossMem)» создан (Рабочий стол и «Пуск»). Штатный ярлык не изменён.',
            guideToggle: 'Инструкция для Codex и Claude',
            guideCodexWin: 'Codex Desktop: запускайте отдельный ярлык «Codex (CrossMem)» (Рабочий стол / «Пуск») — откроется ваш официальный Codex (те же чаты и аккаунт) с шапкой 1-в-1 (поиск, память, закладки, контекст %) и шкалой квот 5h/1w внизу у модели. Штатный ярлык Codex не изменён — в нём $crossmem тоже работает через MCP.',
            guideCodexMac: 'Codex Desktop (macOS): запускайте команду ниже для нативной шапки 1-в-1 и квот 5h/1w, либо используйте $crossmem в обычном Codex.',
            guideClaude: 'Claude Desktop / Code: перезапустите Claude один раз и введите /crossmem или напишите «открой CrossMem». Ключи и память ~/.crossmem/ общие.',
            copyCmd: 'Копировать команду',
            copied: '✓ Скопировано!',
            starCta: 'Поставить звезду CrossMem'
        },
        uk: {
            secTitle: 'CrossMem для Codex і Claude',
            secHint: 'Встановлення спільної пам’яті, пошуку <50 мс, закладок і шкали квот 5h/1w в 1 клік (0 патчингу IDE).',
            starShort: 'Зірка CrossMem',
            install: 'Встановити',
            resync: 'Оновити',
            connect: 'Підключити',
            shortcutBtn: 'Ярлик',
            launchBtn: 'Відкрити',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ Ярлик «Codex (CrossMem)» готовий',
            codexConnectedNoSc: '✓ MCP + $crossmem · натисніть «Ярлик» для шапки й квот 5h/1w',
            codexDetected: 'Знайдено на ПК — поставить MCP, $crossmem і окремий ярлик «Codex (CrossMem)»',
            claudeConnected: '✓ Підключено (MCP + команда /crossmem)',
            claudeDetected: 'Знайдено на ПК — поставить MCP + скіл /crossmem',
            agyConnected: '✓ Підключено (MCP + спільна база ~/.crossmem/memory.db)',
            detectedSimple: 'Знайдено — натисніть «Підключити»',
            notFound: 'Не знайдено на ПК',
            doneCodexSc: '✓ Codex готовий! Створено окремий ярлик «Codex (CrossMem)» (Робочий стіл і Пуск).',
            doneCodex: '✓ Codex підключено! Перезапустіть Codex та введіть $crossmem.',
            doneClaude: '✓ Claude підключено! Перезапустіть Claude та введіть /crossmem.',
            doneCodexPp: '✓ Розширення CrossMem встановлено в Codex++!',
            doneShortcut: '✓ Ярлик «Codex (CrossMem)» створено. Штатний ярлик не змінено.',
            guideToggle: 'Інструкція для Codex і Claude',
            guideCodexWin: 'Codex Desktop: запускайте окремий ярлик «Codex (CrossMem)» — ваш офіційний Codex відкриється з шапкою 1-в-1 та шкалою квот 5h/1w біля моделі. Штатний ярлик не змінено ($crossmem працює і там через MCP).',
            guideCodexMac: 'Codex Desktop (macOS): використовуйте команду запуску нижче або $crossmem у звичайному Codex.',
            guideClaude: 'Claude Desktop / Code: перезапустіть Claude раз і введіть /crossmem. Ключі й пам’ять ~/.crossmem/ спільні.',
            copyCmd: 'Копіювати команду',
            copied: '✓ Скопійовано!',
            starCta: 'Поставити зірку CrossMem'
        },
        de: {
            secTitle: 'CrossMem für Codex & Claude',
            secHint: 'Geteilter Speicher, <50ms-Suche, Lesezeichen & 5h/1w-Quota per 1-Klick (ohne Binary-Patching).',
            starShort: 'CrossMem ⭐',
            install: 'Installieren',
            resync: 'Aktualisieren',
            connect: 'Verbinden',
            shortcutBtn: 'Verknüpfung',
            launchBtn: 'Starten',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ Verknüpfung „Codex (CrossMem)“ bereit',
            codexConnectedNoSc: '✓ MCP + $crossmem · „Verknüpfung“ für Kopfzeile & 5h/1w-HUD',
            codexDetected: 'Erkannt — installiert MCP, $crossmem & separate „Codex (CrossMem)“-Verknüpfung',
            claudeConnected: '✓ Verbunden (MCP + /crossmem)',
            claudeDetected: 'Erkannt — installiert MCP + /crossmem-Skill',
            agyConnected: '✓ Verbunden (MCP + ~/.crossmem/memory.db)',
            detectedSimple: 'Erkannt — auf Verbinden klicken',
            notFound: 'Nicht auf diesem PC gefunden',
            doneCodexSc: '✓ Codex bereit! Separate Verknüpfung „Codex (CrossMem)“ erstellt.',
            doneCodex: '✓ Codex verbunden! Starte Codex neu und nutze $crossmem.',
            doneClaude: '✓ Claude verbunden! Starte Claude neu und gib /crossmem ein.',
            doneCodexPp: '✓ CrossMem-Erweiterung in Codex++ installiert!',
            doneShortcut: '✓ Verknüpfung „Codex (CrossMem)“ erstellt (Original unverändert).',
            guideToggle: 'Anleitung für Codex & Claude',
            guideCodexWin: 'Codex Desktop: Starte die separate Verknüpfung „Codex (CrossMem)“ — dein offizielles Codex startet mit 1-in-1-Leiste & 5h/1w-Quota unten. Die Original-Verknüpfung bleibt unberührt ($crossmem läuft dort via MCP).',
            guideCodexMac: 'Codex Desktop (macOS): Nutze den Startbefehl unten oder $crossmem im regulären Codex.',
            guideClaude: 'Claude Desktop / Code: Claude einmal neu starten, dann /crossmem eingeben. Schlüssel & Speicher sind geteilt.',
            copyCmd: 'CLI-Befehl kopieren',
            copied: '✓ Kopiert!',
            starCta: 'CrossMem auf GitHub bewerten'
        },
        es: {
            secTitle: 'CrossMem en Codex y Claude',
            secHint: 'Instala memoria compartida, búsqueda <50ms, marcadores y cuota 5h/1w en 1 clic (sin parchar binarios).',
            starShort: 'Estrella CrossMem',
            install: 'Instalar',
            resync: 'Actualizar',
            connect: 'Conectar',
            shortcutBtn: 'Acceso directo',
            launchBtn: 'Abrir',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ Acceso directo «Codex (CrossMem)» listo',
            codexConnectedNoSc: '✓ MCP + $crossmem · pulsa Acceso directo para barra y cuota 5h/1w',
            codexDetected: 'Detectado — instala MCP, $crossmem y acceso directo «Codex (CrossMem)»',
            claudeConnected: '✓ Conectado (MCP + /crossmem)',
            claudeDetected: 'Detectado — instala MCP + /crossmem',
            agyConnected: '✓ Conectado (MCP + ~/.crossmem/memory.db)',
            detectedSimple: 'Detectado — pulsa Conectar',
            notFound: 'No detectado en este PC',
            doneCodexSc: '✓ ¡Codex listo! Acceso directo «Codex (CrossMem)» creado.',
            doneCodex: '✓ ¡Codex conectado! Reinicia Codex y usa $crossmem.',
            doneClaude: '✓ ¡Claude conectado! Reinicia Claude y escribe /crossmem.',
            doneCodexPp: '✓ ¡Extensión CrossMem instalada en Codex++!',
            doneShortcut: '✓ Acceso directo «Codex (CrossMem)» creado (el original no se modifica).',
            guideToggle: 'Guía rápida para Codex y Claude',
            guideCodexWin: 'Codex Desktop: abre el acceso directo «Codex (CrossMem)» — tu Codex oficial se abrirá con la barra 1-a-1 y la cuota 5h/1w abajo. Tu acceso original no cambia ($crossmem sigue funcionando vía MCP).',
            guideCodexMac: 'Codex Desktop (macOS): usa el comando de inicio de abajo o $crossmem en Codex normal.',
            guideClaude: 'Claude Desktop / Code: reinicia Claude una vez y escribe /crossmem. Claves y memoria son compartidas.',
            copyCmd: 'Copiar comando CLI',
            copied: '✓ ¡Copiado!',
            starCta: 'Dar estrella a CrossMem'
        },
        fr: {
            secTitle: 'CrossMem dans Codex & Claude',
            secHint: 'Mémoire partagée, recherche <50ms, signets et quota 5h/1w en 1 clic (zéro patch binaire).',
            starShort: 'Étoile CrossMem',
            install: 'Installer',
            resync: 'Mettre à jour',
            connect: 'Connecter',
            shortcutBtn: 'Raccourci',
            launchBtn: 'Lancer',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ Raccourci « Codex (CrossMem) » prêt',
            codexConnectedNoSc: '✓ MCP + $crossmem · cliquez Raccourci pour la barre et quota 5h/1w',
            codexDetected: 'Détecté — installe MCP, $crossmem et un raccourci « Codex (CrossMem) »',
            claudeConnected: '✓ Connecté (MCP + /crossmem)',
            claudeDetected: 'Détecté — installe MCP + /crossmem',
            agyConnected: '✓ Connecté (MCP + ~/.crossmem/memory.db)',
            detectedSimple: 'Détecté — cliquez Connecter',
            notFound: 'Non détecté sur ce PC',
            doneCodexSc: '✓ Codex prêt ! Raccourci séparé « Codex (CrossMem) » créé.',
            doneCodex: '✓ Codex connecté ! Redémarrez Codex et tapez $crossmem.',
            doneClaude: '✓ Claude connecté ! Redémarrez Claude et tapez /crossmem.',
            doneCodexPp: '✓ Extension CrossMem installée dans Codex++ !',
            doneShortcut: '✓ Raccourci « Codex (CrossMem) » créé (original intact).',
            guideToggle: 'Guide rapide Codex & Claude',
            guideCodexWin: 'Codex Desktop : lancez le raccourci séparé « Codex (CrossMem) » — votre Codex officiel s’ouvre avec la barre 1-pour-1 et le quota 5h/1w en bas. Votre raccourci d’origine reste intact ($crossmem fonctionne aussi via MCP).',
            guideCodexMac: 'Codex Desktop (macOS) : utilisez la commande ci-dessous ou $crossmem dans Codex.',
            guideClaude: 'Claude Desktop / Code : redémarrez Claude une fois puis tapez /crossmem. Clés et mémoire sont partagées.',
            copyCmd: 'Copier la commande',
            copied: '✓ Copié !',
            starCta: 'Mettre une étoile à CrossMem'
        },
        'pt-BR': {
            secTitle: 'CrossMem no Codex e Claude',
            secHint: 'Instale memória compartilhada, busca <50ms, favoritos e cota 5h/1w em 1 clique (sem patch binário).',
            starShort: 'Estrela CrossMem',
            install: 'Instalar',
            resync: 'Atualizar',
            connect: 'Conectar',
            shortcutBtn: 'Atalho',
            launchBtn: 'Abrir',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ Atalho "Codex (CrossMem)" pronto',
            codexConnectedNoSc: '✓ MCP + $crossmem · clique em Atalho para barra e cota 5h/1w',
            codexDetected: 'Detectado — instala MCP, $crossmem e atalho separado "Codex (CrossMem)"',
            claudeConnected: '✓ Conectado (MCP + /crossmem)',
            claudeDetected: 'Detectado — instala MCP + /crossmem',
            agyConnected: '✓ Conectado (MCP + ~/.crossmem/memory.db)',
            detectedSimple: 'Detectado — clique em Conectar',
            notFound: 'Não detectado neste PC',
            doneCodexSc: '✓ Codex pronto! Atalho separado "Codex (CrossMem)" criado.',
            doneCodex: '✓ Codex conectado! Reinicie o Codex e use $crossmem.',
            doneClaude: '✓ Claude conectado! Reinicie o Claude e digite /crossmem.',
            doneCodexPp: '✓ Extensão CrossMem instalada no Codex++!',
            doneShortcut: '✓ Atalho "Codex (CrossMem)" criado (o original não foi alterado).',
            guideToggle: 'Guia rápido Codex e Claude',
            guideCodexWin: 'Codex Desktop: abra o atalho separado "Codex (CrossMem)" — seu Codex oficial abrirá com barra 1-para-1 e cota 5h/1w embaixo. O atalho original permanece intacto ($crossmem funciona via MCP).',
            guideCodexMac: 'Codex Desktop (macOS): use o comando abaixo ou $crossmem no Codex normal.',
            guideClaude: 'Claude Desktop / Code: reinicie o Claude uma vez e digite /crossmem. Chaves e memória são compartilhadas.',
            copyCmd: 'Copiar comando CLI',
            copied: '✓ Copiado!',
            starCta: 'Dar estrela ao CrossMem'
        },
        tr: {
            secTitle: 'Codex ve Claude için CrossMem',
            secHint: 'Paylaşılan bellek, <50ms arama, yer imleri ve 5h/1w kota göstergesini 1 tıkla kurun (yama yok).',
            starShort: 'CrossMem Yıldız',
            install: 'Kur',
            resync: 'Güncelle',
            connect: 'Bağla',
            shortcutBtn: 'Kısayol',
            launchBtn: 'Başlat',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ "Codex (CrossMem)" kısayolu hazır',
            codexConnectedNoSc: '✓ MCP + $crossmem · üst çubuk ve 5h/1w için Kısayol’a tıklayın',
            codexDetected: 'Algılandı — MCP, $crossmem ve ayrı "Codex (CrossMem)" kısayolu kurar',
            claudeConnected: '✓ Bağlı (MCP + /crossmem)',
            claudeDetected: 'Algılandı — MCP + /crossmem kurar',
            agyConnected: '✓ Bağlı (MCP + ~/.crossmem/memory.db)',
            detectedSimple: 'Algılandı — Bağla’ya tıklayın',
            notFound: 'Bu bilgisayarda bulunamadı',
            doneCodexSc: '✓ Codex hazır! Ayrı "Codex (CrossMem)" kısayolu oluşturuldu.',
            doneCodex: '✓ Codex bağlandı! Codex’i yeniden başlatıp $crossmem yazın.',
            doneClaude: '✓ Claude bağlandı! Claude’u yeniden başlatıp /crossmem yazın.',
            doneCodexPp: '✓ CrossMem uzantısı Codex++ içine kuruldu!',
            doneShortcut: '✓ "Codex (CrossMem)" kısayolu oluşturuldu (orijinal kısayola dokunulmadı).',
            guideToggle: 'Codex & Claude hızlı rehberi',
            guideCodexWin: 'Codex Desktop: ayrı "Codex (CrossMem)" kısayolunu açın — resmi Codex uygulamanız üst çubuk ve alttaki 5h/1w kota göstergesiyle açılır. Orijinal kısayol değişmez ($crossmem MCP ile çalışır).',
            guideCodexMac: 'Codex Desktop (macOS): aşağıdaki başlatma komutunu veya normal Codex’te $crossmem kullanın.',
            guideClaude: 'Claude Desktop / Code: Claude’u bir kez yeniden başlatın ve /crossmem yazın. Anahtarlar ve bellek ortaktır.',
            copyCmd: 'CLI komutunu kopyala',
            copied: '✓ Kopyalandı!',
            starCta: 'CrossMem’e GitHub’da yıldız ver'
        },
        'zh-CN': {
            secTitle: '在 Codex 和 Claude 中使用 CrossMem',
            secHint: '一键安装共享记忆、<50ms 搜索、书签与 5h/1w 额度条（零修改 IDE 文件）。',
            starShort: '给 CrossMem 点星',
            install: '安装',
            resync: '更新',
            connect: '连接',
            shortcutBtn: '快捷方式',
            launchBtn: '启动',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ “Codex (CrossMem)” 快捷方式已就绪',
            codexConnectedNoSc: '✓ MCP + $crossmem · 点击“快捷方式”启用顶栏与 5h/1w 额度',
            codexDetected: '已检测到 — 安装 MCP、$crossmem 与独立快捷方式“Codex (CrossMem)”',
            claudeConnected: '✓ 已连接（MCP + /crossmem 命令）',
            claudeDetected: '已检测到 — 安装 MCP + /crossmem 技能',
            agyConnected: '✓ 已连接（MCP + 共享库 ~/.crossmem/memory.db）',
            detectedSimple: '已检测到 — 点击连接',
            notFound: '未在此电脑检测到',
            doneCodexSc: '✓ Codex 配置完成！已在桌面和开始菜单创建独立快捷方式“Codex (CrossMem)”。',
            doneCodex: '✓ Codex 已连接！重启 Codex 并输入 $crossmem。',
            doneClaude: '✓ Claude 已连接！重启 Claude 一次并输入 /crossmem。',
            doneCodexPp: '✓ CrossMem 扩展已安装到 Codex++！',
            doneShortcut: '✓ 已创建快捷方式“Codex (CrossMem)”（未修改原快捷方式）。',
            guideToggle: 'Codex 与 Claude 使用说明',
            guideCodexWin: 'Codex Desktop：运行独立的“Codex (CrossMem)”快捷方式即可在官方 Codex 中开启 1:1 顶栏与底部 5h/1w 额度条（同账号与对话，零文件修改）。原快捷方式不受影响，仍可通过 MCP 使用 $crossmem。',
            guideCodexMac: 'Codex Desktop (macOS)：运行下方启动命令启用顶栏与额度条，或在原版 Codex 中使用 $crossmem。',
            guideClaude: 'Claude Desktop / Code：重启 Claude 一次，输入 /crossmem 或“打开 CrossMem”。API 密钥与记忆全局共享。',
            copyCmd: '复制安装命令',
            copied: '✓ 已复制！',
            starCta: '在 GitHub 为 CrossMem 点星'
        },
        'zh-TW': {
            secTitle: '在 Codex 與 Claude 中使用 CrossMem',
            secHint: '一鍵安裝共享記憶、<50ms 搜尋、書籤與 5h/1w 額度條（零修改 IDE 檔案）。',
            starShort: '為 CrossMem 點星',
            install: '安裝',
            resync: '更新',
            connect: '連線',
            shortcutBtn: '捷徑',
            launchBtn: '啟動',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ 「Codex (CrossMem)」捷徑已就緒',
            codexConnectedNoSc: '✓ MCP + $crossmem · 點擊「捷徑」啟用頂欄與 5h/1w 額度',
            codexDetected: '已偵測 — 安裝 MCP、$crossmem 與獨立捷徑「Codex (CrossMem)」',
            claudeConnected: '✓ 已連線（MCP + /crossmem 指令）',
            claudeDetected: '已偵測 — 安裝 MCP + /crossmem 技能',
            agyConnected: '✓ 已連線（MCP + ~/.crossmem/memory.db）',
            detectedSimple: '已偵測 — 點擊連線',
            notFound: '未在此電腦偵測到',
            doneCodexSc: '✓ Codex 完成！已建立獨立捷徑「Codex (CrossMem)」。',
            doneCodex: '✓ Codex 已連線！重啟 Codex 並輸入 $crossmem。',
            doneClaude: '✓ Claude 已連線！重啟 Claude 一次並輸入 /crossmem。',
            doneCodexPp: '✓ CrossMem 擴充已安裝到 Codex++！',
            doneShortcut: '✓ 已建立捷徑「Codex (CrossMem)」（不改動原捷徑）。',
            guideToggle: 'Codex 與 Claude 使用說明',
            guideCodexWin: 'Codex Desktop：啟動獨立的「Codex (CrossMem)」捷徑，即可在官方 Codex 中開啟 1:1 頂欄與底部 5h/1w 額度條。原捷徑不受影響，$crossmem 仍可透過 MCP 使用。',
            guideCodexMac: 'Codex Desktop (macOS)：執行下方指令或於原版 Codex 使用 $crossmem。',
            guideClaude: 'Claude Desktop / Code：重啟 Claude 一次並輸入 /crossmem，金鑰與記憶自動共享。',
            copyCmd: '複製安裝指令',
            copied: '✓ 已複製！',
            starCta: '在 GitHub 為 CrossMem 點星'
        },
        ja: {
            secTitle: 'Codex & Claude 用 CrossMem',
            secHint: '共有メモリ・<50ms検索・ブックマーク・5h/1wクォータを1クリック導入（バイナリ改変なし）。',
            starShort: 'CrossMem ⭐',
            install: '導入',
            resync: '更新',
            connect: '接続',
            shortcutBtn: 'ショートカット',
            launchBtn: '起動',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓「Codex (CrossMem)」ショートカット作成済',
            codexConnectedNoSc: '✓ MCP + $crossmem · ショートカット作成でヘッダー＆5h/1w表示',
            codexDetected: '検出済 — MCP・$crossmem・専用ショートカットを作成します',
            claudeConnected: '✓ 接続済（MCP + /crossmem）',
            claudeDetected: '検出済 — MCP + /crossmem スキルを導入',
            agyConnected: '✓ 接続済（MCP + ~/.crossmem/memory.db）',
            detectedSimple: '検出済 — 接続をクリック',
            notFound: 'このPCでは未検出',
            doneCodexSc: '✓ Codex 導入完了！専用ショートカット「Codex (CrossMem)」を作成しました。',
            doneCodex: '✓ Codex 接続完了！再起動して $crossmem を入力してください。',
            doneClaude: '✓ Claude 接続完了！再起動して /crossmem を入力してください。',
            doneCodexPp: '✓ Codex++ に CrossMem 拡張を導入しました！',
            doneShortcut: '✓「Codex (CrossMem)」ショートカットを作成しました（元のアイコンは未変更）。',
            guideToggle: 'Codex & Claude 使い方ガイド',
            guideCodexWin: 'Codex Desktop：専用の「Codex (CrossMem)」ショートカットから起動すると、公式 Codex に 1:1 トップバーと下部の 5h/1w クォータが表示されます。元のアイコンは変更されず $crossmem も動作します。',
            guideCodexMac: 'Codex Desktop (macOS)：下の起動コマンドを使うか、通常の Codex で $crossmem を実行してください。',
            guideClaude: 'Claude Desktop / Code：一度再起動し /crossmem と入力してください。キーとメモリは共有されます。',
            copyCmd: 'CLIコマンドをコピー',
            copied: '✓ コピー済！',
            starCta: 'GitHubでCrossMemにスター'
        },
        ko: {
            secTitle: 'Codex & Claude용 CrossMem',
            secHint: '공유 메모리, <50ms 검색, 북마크, 5h/1w 한도 표시를 1클릭 설치 (바이너리 패치 없음).',
            starShort: 'CrossMem ⭐',
            install: '설치',
            resync: '업데이트',
            connect: '연결',
            shortcutBtn: '바로가기',
            launchBtn: '실행',
            codexPpBtn: '+ Codex++',
            codexConnectedSc: '✓ MCP + $crossmem · ✓ "Codex (CrossMem)" 바로가기 준비됨',
            codexConnectedNoSc: '✓ MCP + $crossmem · 상단바·5h/1w 표시용 바로가기 생성 가능',
            codexDetected: '감지됨 — MCP, $crossmem 및 별도 "Codex (CrossMem)" 바로가기 설치',
            claudeConnected: '✓ 연결됨 (MCP + /crossmem)',
            claudeDetected: '감지됨 — MCP + /crossmem 스킬 설치',
            agyConnected: '✓ 연결됨 (MCP + ~/.crossmem/memory.db)',
            detectedSimple: '감지됨 — 연결 클릭',
            notFound: '이 PC에서 감지되지 않음',
            doneCodexSc: '✓ Codex 준비 완료! 별도 "Codex (CrossMem)" 바로가기를 생성했습니다.',
            doneCodex: '✓ Codex 연결 완료! Codex를 재시작하고 $crossmem을 입력하세요.',
            doneClaude: '✓ Claude 연결 완료! Claude를 재시작하고 /crossmem을 입력하세요.',
            doneCodexPp: '✓ Codex++에 CrossMem 확장이 설치되었습니다!',
            doneShortcut: '✓ "Codex (CrossMem)" 바로가기 생성 완료 (기존 아이콘 변경 없음).',
            guideToggle: 'Codex & Claude 빠른 안내',
            guideCodexWin: 'Codex Desktop: 별도의 "Codex (CrossMem)" 바로가기로 실행하면 공식 Codex에 1:1 상단바와 하단 5h/1w 한도가 표시됩니다. 기존 바로가기는 그대로 유지되며 $crossmem도 MCP로 작동합니다.',
            guideCodexMac: 'Codex Desktop (macOS): 아래 실행 명령을 사용하거나 일반 Codex에서 $crossmem을 사용하세요.',
            guideClaude: 'Claude Desktop / Code: Claude를 한 번 재시작한 뒤 /crossmem을 입력하세요. API 키와 메모리가 자동 공유됩니다.',
            copyCmd: 'CLI 설치 명령 복사',
            copied: '✓ 복사됨!',
            starCta: 'GitHub에서 CrossMem 스타'
        }
    };
    function cmIdeText(key) {
        const raw = (typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en') || 'en';
        const d = AGY_CM_IDE_I18N[raw] || AGY_CM_IDE_I18N[raw.split('-')[0]] || AGY_CM_IDE_I18N.en;
        return d[key] || AGY_CM_IDE_I18N.en[key] || '';
    }
    let cmGuideExpanded = false;

    function openExternalUrl(url) {
        if (window.electronNative && typeof window.electronNative.openExternal === 'function') {
            window.electronNative.openExternal(url);
        } else if (typeof window.__antigravity_open_external === 'function') {
            window.__antigravity_open_external(url);
        } else {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    }

    const popupBackdrop = document.createElement('div');
    popupBackdrop.id = 'antigravity-popup-backdrop';
    popupBackdrop.className = 'agy-popup-backdrop';

    const langDropdown = document.createElement('div');
    langDropdown.id = 'agy-lang-dropdown';
    langDropdown.className = 'agy-lang-dropdown';
    langDropdown.setAttribute('role', 'listbox');
    let langOpenedAt = 0;

    const AGY_TOP_ICONS = {
        layers: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
        sliders: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
        sliders2: '<svg class="agy-settings-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true"><line x1="4" y1="8.5" x2="7.1" y2="8.5"/><circle cx="9.5" cy="8.5" r="2.4"/><line x1="11.9" y1="8.5" x2="20" y2="8.5"/><line x1="4" y1="15.5" x2="12.1" y2="15.5"/><circle cx="14.5" cy="15.5" r="2.4"/><line x1="16.9" y1="15.5" x2="20" y2="15.5"/></svg>',
        refresh: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>',
        download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
        power: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
        star: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
        heart: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
        message: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
        trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
        search: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="11" cy="11" r="7.5"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></svg>',
        sparkle: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>',
        globe: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
        book: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
        receipt: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
        notebookPen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/><path d="M4 7V4a1 1 0 0 1 1-1h7"/><path d="M4 11h4"/></svg>',
        dossierPen: '<svg class="cm-dossier-svg" width="15.5" height="15.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.5"/><line x1="8" y1="9" x2="11" y2="9"/><line x1="8" y1="13" x2="10" y2="13"/><path class="cm-nib" d="M18.375 2.625a2.121 2.121 0 1 1 3 3L12.5 14.5l-4 1 1-4Z"/></svg>',
        compass: '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
    };

    const isMacPlatform = (typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent || ''));
    const searchShortcutLabel = isMacPlatform ? '⌘⇧F' : 'Ctrl+Shift+F';

    const wrapper = document.createElement('div');
    wrapper.id = 'antigravity-topbar-controls';
    wrapper.className = 'topbar-controls-wrapper';
    wrapper.innerHTML = `
        <div id="agy-search-topbar-btn" class="agy-bm-topbar-btn visible agy-search-topbar-btn" role="button" tabindex="0">
            ${AGY_TOP_ICONS.search}
        </div>
        <div id="agy-chronicle-topbar-btn" class="agy-bm-topbar-btn agy-chr-topbar-btn" role="button" tabindex="0" title="Память проекта&#10;Цифра — тем в фокусе у агента&#10;Перо: зелёное = авто · белое = только запись · песочные часы = идёт разбор">
            ${AGY_TOP_ICONS.dossierPen}
            <span class="agy-bm-topbar-count" id="agy-chronicle-topbar-count" style="display:none;">0</span>
            <span class="agy-chr-busy-spin" id="agy-chronicle-busy-spin" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg></span>
        </div>
        <div id="agy-bm-topbar-btn" class="agy-bm-topbar-btn" role="button" tabindex="0">
            <span class="agy-bm-topbar-icon"></span>
            <span class="agy-bm-topbar-count" style="display:none;">0</span>
        </div>
        <div id="agy-ctx-mini-bar" class="agy-ctx-mini-bar" role="button" tabindex="0">
            <span id="agy-ctx-split-glyph" class="agy-ctx-split-glyph" aria-hidden="true" style="display:none;"></span>
            <div class="agy-ctx-mini-track"><div class="agy-ctx-mini-fill"></div></div>
            <span class="agy-ctx-mini-pct">0%</span>
        </div>
        <div id="antigravity-version-btn" class="version-status-btn state-ok" role="button" tabindex="0">
            ${AGY_TOP_ICONS.sliders2}
            <span class="agy-info-dot" id="version-btn-dot" aria-hidden="true"></span>
        </div>
        <div id="antigravity-lang-switcher" class="lang-switcher">
            <div class="lang-btn" id="lang-btn-en" role="button" tabindex="0"><span>EN</span></div>
            <div class="lang-btn" id="lang-btn-alt" role="button" tabindex="0"><span id="lang-btn-alt-label">RU</span></div>
            <div class="lang-btn lang-caret-btn" id="lang-btn-menu" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false"><span>▾</span></div>
        </div>
        <div class="update-popup" id="update-popup-card">
            <div class="update-popup-header">
                <div class="agy-brand-wrap">
                    <span class="agy-brand-icon">${AGY_TOP_ICONS.layers}</span>
                    <div class="agy-brand-text">
                        <div class="agy-brand-title" id="agy-brand-title">AntiGravity Features</div>
                        <div class="agy-brand-sub" id="agy-brand-sub">v${currentLocalVersion} · Toolkit</div>
                    </div>
                </div>
                <div class="update-popup-close" id="update-popup-close" role="button" tabindex="0">✕</div>
            </div>
            <div class="agy-tabs-row">
                <button type="button" class="agy-tab-btn active" id="agy-tab-chat">${AGY_TOP_ICONS.sliders}<span id="agy-tab-chat-lbl">Chat</span></button>
                <button type="button" class="agy-tab-btn" id="agy-tab-search">${AGY_TOP_ICONS.search}<span id="agy-tab-search-lbl">Search</span></button>
                <button type="button" class="agy-tab-btn" id="agy-tab-ai">${AGY_TOP_ICONS.sparkle}<span id="agy-tab-ai-lbl">AI</span><span class="agy-tab-dot" id="agy-tab-ai-dot"></span></button>
                <button type="button" class="agy-tab-btn" id="agy-tab-modules">${AGY_TOP_ICONS.layers}<span id="agy-tab-modules-lbl">Modules</span></button>
                <button type="button" class="agy-tab-btn" id="agy-tab-updates">${AGY_TOP_ICONS.refresh}<span id="agy-tab-updates-lbl">Info</span><span class="agy-tab-dot" id="agy-tab-updates-dot"></span></button>
            </div>

            <!-- TAB 1: CHAT & CONTEXT -->
            <div class="agy-tab-pane active" id="agy-pane-chat">
                <div class="agy-section-card">
                    <div class="update-toggle-row agy-card-head-row" id="tk-row-ctx-enable">
                        <span class="agy-sec-title-wrap"><span class="agy-section-title" id="tk-sec-ctx">Chat Context</span><button type="button" class="agy-sec-help-btn" data-guide-section="chat" aria-label="Help">?</button></span>
                        <div class="update-toggle-switch active" id="tk-sw-ctx-enable" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="agy-sub-options" id="tk-ctx-sub">
                        <div class="update-toggle-row" id="tk-row-ctx-minibar">
                            <div class="agy-row-text">
                                <span class="update-toggle-label" id="tk-lbl-ctx-minibar">Topbar indicator</span>
                                <span class="agy-row-hint" id="tk-hint-ctx-minibar">Compact % indicator in topbar</span>
                            </div>
                            <div class="update-toggle-switch active" id="tk-sw-ctx-minibar" role="switch" aria-checked="true">
                                <div class="update-toggle-knob"></div>
                            </div>
                        </div>
                        <div class="update-toggle-row" id="tk-row-ctx-autopopup">
                            <div class="agy-row-text">
                                <span class="update-toggle-label" id="tk-lbl-ctx-autopopup">Auto-alert</span>
                                <span class="agy-row-hint" id="tk-hint-ctx-autopopup">Off while topbar indicator is visible</span>
                            </div>
                            <div class="update-toggle-switch active" id="tk-sw-ctx-autopopup" role="switch" aria-checked="true">
                                <div class="update-toggle-knob"></div>
                            </div>
                        </div>
                        <div class="agy-slider-block">
                            <div class="agy-slider-head">
                                <span class="agy-slider-lbl" id="tk-lbl-ctx-threshold">Alert threshold</span>
                                <span class="agy-slider-val" id="tk-val-ctx-threshold">80%</span>
                            </div>
                            <input type="range" id="tk-rng-ctx-threshold" class="agy-range-input" min="50" max="95" step="5" value="80" />
                        </div>
                    </div>
                </div>

                <div class="agy-section-card">
                    <div class="agy-sec-title-wrap"><span class="agy-section-title" id="tk-sec-ux">Chat Interface</span><button type="button" class="agy-sec-help-btn" data-guide-section="chat" aria-label="Help">?</button></div>
                    <div class="agy-width-block">
                        <div class="agy-slider-head">
                            <span class="update-toggle-label" id="tk-lbl-chat-width">Column width</span>
                            <span class="agy-width-cur" id="tk-val-chat-width">Std</span>
                        </div>
                        <div class="agy-seg-group" id="tk-seg-width">
                            <button type="button" class="agy-seg-btn" data-width="default" id="tk-w-default">Std</button>
                            <button type="button" class="agy-seg-btn" data-width="wide" id="tk-w-wide">960px</button>
                            <button type="button" class="agy-seg-btn" data-width="wider" id="tk-w-wider">1200px</button>
                            <button type="button" class="agy-seg-btn" data-width="full" id="tk-w-full">Full</button>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-pnav">
                        <span class="update-toggle-label" id="tk-lbl-pnav">Chat message bookmarks</span>
                        <div class="update-toggle-switch active" id="tk-sw-pnav" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-quota">
                        <span class="update-toggle-label" id="tk-lbl-quota">Model quota indicator</span>
                        <div class="update-toggle-switch active" id="tk-sw-quota" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-hide-upgrade">
                        <div class="agy-row-text">
                            <span class="update-toggle-label" id="tk-lbl-hide-upgrade">Hide Upgrade banner</span>
                            <span class="agy-row-hint" id="tk-hint-hide-upgrade">Hides AI Ultra promo card (moves link to Info tab)</span>
                        </div>
                        <div class="update-toggle-switch" id="tk-sw-hide-upgrade" role="switch" aria-checked="false">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-hide-lang">
                        <div class="agy-row-text">
                            <span class="update-toggle-label" id="tk-lbl-hide-lang">Hide language switcher</span>
                            <span class="agy-row-hint" id="tk-hint-hide-lang">Hides topbar capsule (switch inside Info tab)</span>
                        </div>
                        <div class="update-toggle-switch" id="tk-sw-hide-lang" role="switch" tabindex="0" aria-checked="false">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                </div>

                <button type="button" class="agy-export-btn" id="tk-btn-export-md">
                    <span class="agy-export-left">${AGY_TOP_ICONS.download}<span id="tk-lbl-export-md">Export chat to Markdown</span></span>
                    <span class="agy-md-pill">.md</span>
                </button>
                <button type="button" class="agy-export-btn" id="tk-btn-chat-receipt" style="margin-top:6px;">
                    <span class="agy-export-left">${AGY_TOP_ICONS.receipt}<span id="tk-lbl-chat-receipt">Chat receipt / card</span></span>
                    <span class="agy-md-pill">PNG</span>
                </button>
            </div>

            <!-- TAB 2: SEARCH & MEMORY -->
            <div class="agy-tab-pane" id="agy-pane-search">
                <div id="tk-search-profile-bar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:9px;background:rgba(16,185,129,0.07);border:1px solid rgba(16,185,129,0.24);font-size:11px;margin-bottom:8px;">
                    <span style="display:inline-flex;align-items:center;gap:6px;font-weight:600;color:#e2e8f0;"><span style="width:6px;height:6px;border-radius:999px;background:#34d399;flex-shrink:0;"></span><span id="tk-search-profile-lbl">Profile: AntiGravity · independent per IDE</span></span>
                    <button type="button" class="agy-mod-app-btn" id="tk-search-apply-all-btn" style="padding:3px 8px;font-size:10.5px;border-radius:7px;white-space:nowrap;">Apply to all IDEs</button>
                </div>
                <button type="button" class="agy-export-btn" id="tk-btn-open-search">
                    <span class="agy-export-left">${AGY_TOP_ICONS.search}<span id="tk-lbl-open-search">Search conversations</span></span>
                    <span class="agy-md-pill">${searchShortcutLabel}</span>
                </button>

                <div class="agy-section-card">
                    <div class="agy-slider-head">
                        <span class="agy-sec-title-wrap"><span class="agy-section-title" id="tk-sec-mem">Search &amp; Memory</span><button type="button" class="agy-sec-help-btn" data-guide-section="search" aria-label="Help">?</button></span>
                        <span class="agy-md-pill" id="tk-mem-layers-badge">FTS5+ · Graph · MCP</span>
                    </div>
                    <div class="update-toggle-row" id="tk-row-smart-search">
                        <div class="agy-row-text">
                            <span class="update-toggle-label" id="tk-lbl-smart-search">Smart search (BM25+)</span>
                            <span class="agy-row-hint" id="tk-hint-smart-search">Word forms, natural phrases &amp; AI agent MCP skill</span>
                        </div>
                        <div class="update-toggle-switch active" id="tk-sw-smart-search" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-graph">
                        <div class="agy-row-text">
                            <span class="update-toggle-label" id="tk-lbl-graph">Chat relation graph</span>
                            <span class="agy-row-hint" id="tk-hint-graph">Links chats by shared files, symbols &amp; projects (~3 ms)</span>
                        </div>
                        <div class="update-toggle-switch active" id="tk-sw-graph" role="switch" aria-checked="true">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-vector">
                        <div class="agy-row-text">
                            <span class="update-toggle-label" id="tk-lbl-vector">AI semantic search</span>
                            <span class="agy-row-hint" id="tk-hint-vector">Finds chats by meaning &amp; synonyms (ONNX / Ollama / Gemini)</span>
                        </div>
                        <div class="update-toggle-switch" id="tk-sw-vector" role="switch" aria-checked="false">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="agy-vec-panel" id="tk-vec-panel" style="display:none;">
                        <div class="agy-row-hint" id="tk-vec-global-note" style="font-size:10.5px;opacity:0.85;">Shared index across all IDEs on this PC (no duplicate models).</div>
                        <div class="agy-seg-group agy-vec-seg" id="tk-seg-embed-prov">
                            <button type="button" class="agy-seg-btn active" data-provider="onnx" id="tk-emb-p-onnx">ONNX · CPU</button>
                            <button type="button" class="agy-seg-btn" data-provider="ollama" id="tk-emb-p-ollama">Ollama · GPU</button>
                            <button type="button" class="agy-seg-btn" data-provider="gemini" id="tk-emb-p-gemini">Gemini API</button>
                        </div>
                        <div class="agy-seg-group agy-vec-seg" id="tk-seg-vec-model">
                            <button type="button" class="agy-seg-btn active" data-model="e5-small" id="tk-vec-m-fast">Fast · 130 MB</button>
                            <button type="button" class="agy-seg-btn" data-model="gemma-300m" id="tk-vec-m-acc">Accurate · 210 MB</button>
                        </div>
                        <div id="tk-vec-ollama-wrap" style="display:none;flex-direction:column;gap:6px;">
                            <div style="display:flex;gap:4px;flex-wrap:wrap;" id="tk-vec-ollama-presets">
                                <button type="button" class="agy-mod-app-btn" data-ollama-embed="bge-m3" style="padding:2px 7px;font-size:10.5px;border-radius:6px;">bge-m3</button>
                                <button type="button" class="agy-mod-app-btn" data-ollama-embed="qwen3-embedding" style="padding:2px 7px;font-size:10.5px;border-radius:6px;">qwen3-embedding</button>
                                <button type="button" class="agy-mod-app-btn" data-ollama-embed="nomic-embed-text" style="padding:2px 7px;font-size:10.5px;border-radius:6px;">nomic-embed-text</button>
                            </div>
                            <input type="text" id="tk-vec-ollama-inp" class="agy-byok-inp" value="bge-m3" placeholder="bge-m3, qwen3-embedding, nomic-embed-text…" style="width:100%;font-size:11.5px;padding:5px 8px;" />
                        </div>
                        <div class="agy-row-hint" id="tk-vec-gemini-note" style="display:none;font-size:10.5px;">Uses your saved Gemini API key (gemini-embedding-001 · 768d).</div>
                        <div class="agy-vec-status-row">
                            <span class="agy-vec-dot" id="tk-vec-dot"></span>
                            <span class="agy-vec-status-txt" id="tk-vec-status-txt">Optional · 0 MB until downloaded</span>
                        </div>
                        <div class="agy-vec-bar-wrap" id="tk-vec-bar-wrap" style="display:none;">
                            <div class="agy-vec-bar-fill" id="tk-vec-bar-fill" style="width:0%;"></div>
                        </div>
                        <div class="agy-vec-actions" id="tk-vec-actions">
                            <button type="button" class="update-action-btn primary agy-vec-btn" id="tk-vec-install-btn">Download &amp; Index</button>
                            <button type="button" class="update-action-btn secondary agy-vec-btn" id="tk-vec-sync-btn" style="display:none;">Sync</button>
                            <button type="button" class="agy-vec-rm-btn" id="tk-vec-remove-btn" style="display:none;">Remove model</button>
                        </div>
                    </div>
                    <div class="update-toggle-row agy-row-divider" id="tk-row-search-rerank">
                        <div class="agy-row-text">
                            <span class="update-toggle-label" id="tk-lbl-search-rerank">Precision Rerank</span>
                            <span class="agy-row-hint" id="tk-hint-search-rerank">Re-orders top-12 hits via Gemini Decision, offline Ollama, or API LLM</span>
                        </div>
                        <button type="button" class="agy-byok-goto-btn" id="tk-btn-goto-ai" style="display:none;">Setup →</button>
                        <div class="update-toggle-switch" id="tk-sw-search-rerank" role="switch" aria-checked="false">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="agy-vec-panel" id="tk-rerank-panel" style="display:none;">
                        <div class="agy-row-hint" id="tk-rerank-engine-lbl" style="font-size:10.5px;">Rerank engine:</div>
                        <div class="agy-seg-group agy-vec-seg" id="tk-seg-rerank-engine">
                            <button type="button" class="agy-seg-btn active" data-engine="decision" id="tk-rr-e-decision">Decision · 0.3s</button>
                            <button type="button" class="agy-seg-btn" data-engine="ollama" id="tk-rr-e-ollama">Ollama · offline</button>
                            <button type="button" class="agy-seg-btn" data-engine="llm" id="tk-rr-e-llm">API LLM</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TAB 3: AI / BYOK (GEMINI DECISIONS) -->
            <div class="agy-tab-pane" id="agy-pane-ai">
                <div id="tk-agy-profile-bar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:9px;background:rgba(16,185,129,0.07);border:1px solid rgba(16,185,129,0.24);font-size:11px;margin-bottom:8px;">
                    <span style="display:inline-flex;align-items:center;gap:6px;font-weight:600;color:#e2e8f0;"><span style="width:6px;height:6px;border-radius:999px;background:#34d399;flex-shrink:0;"></span><span id="tk-agy-profile-lbl">Профиль: AntiGravity · независимо от других IDE</span></span>
                    <button type="button" class="agy-mod-app-btn" id="tk-agy-apply-all-btn" style="padding:3px 8px;font-size:10.5px;border-radius:7px;white-space:nowrap;">Применить ко всем IDE</button>
                </div>
                <div class="agy-section-card" id="tk-byok-restart-box" style="display:none;">
                    <div class="agy-row-text">
                        <span class="agy-section-title" id="tk-sec-byok-restart">Google Gemini API</span>
                        <span class="agy-row-hint" id="tk-hint-byok-restart">Restart IDE once to activate AI model endpoints</span>
                    </div>
                    <button type="button" class="update-action-btn primary agy-vec-btn" id="tk-byok-restart-btn">${AGY_TOP_ICONS.power}<span id="tk-byok-restart-lbl">Restart</span></button>
                </div>

                <div class="agy-section-card" id="tk-add-conn-card">
                    <div class="agy-slider-head">
                        <span class="agy-sec-title-wrap"><span class="agy-section-title" id="tk-add-conn-title">Подключение моделей</span><button type="button" class="agy-sec-help-btn" data-guide-section="ai" aria-label="Help">?</button></span>
                    </div>
                    <div class="agy-row-hint" id="tk-add-conn-hint">Выберите стандарт API, чтобы подключить облачную или локальную модель.</div>
                    <div id="tk-add-conn-body" class="agy-byok-add-form"></div>

                    <div class="agy-byok-intro" id="tk-byok-intro" style="display:none;margin-top:6px;padding-top:6px;border-top:1px solid rgba(160,174,192,0.16);">
                        <div class="agy-row-hint agy-byok-desc" id="tk-byok-intro-desc">Free Google AI Studio key powers Gemma 4 (14.4k/day), Flash Lite (500/day), Smart Compact, Project Memory, and Decision 1 (10k/day). Stored locally on your PC only.</div>
                        <div class="agy-byok-tip-box" id="tk-byok-intro-tip"></div>
                        <button type="button" class="agy-byok-link-btn" id="tk-byok-get-key-link">Get free key in Google AI Studio ↗</button>
                    </div>

                    <div class="agy-byok-add-form" id="tk-byok-add-form" style="display:none;margin-top:4px;">
                        <div class="agy-byok-field">
                            <span class="agy-byok-field-lbl" id="tk-byok-key-lbl">Google AI Studio API key</span>
                            <input type="password" id="tk-byok-key-inp" class="agy-byok-inp" placeholder="Paste AIza... key" autocomplete="off" spellcheck="false" />
                        </div>
                        <div class="agy-byok-field">
                            <span class="agy-byok-field-lbl agy-byok-field-opt" id="tk-byok-name-lbl">Key name (optional)</span>
                            <input type="text" id="tk-byok-lbl-inp" class="agy-byok-inp" placeholder="e.g. Primary — to tell multiple keys apart" maxlength="24" autocomplete="off" />
                        </div>
                        <button type="button" class="update-action-btn primary agy-vec-btn" id="tk-byok-add-btn">Verify &amp; Save key</button>
                        <div class="agy-byok-msg" id="tk-byok-msg" style="display:none;"></div>
                    </div>
                </div>

                <div class="agy-section-card" id="tk-ext-prov-card" style="display:none;">
                    <div class="agy-slider-head">
                        <span class="agy-section-title" id="tk-ext-prov-title">Подключённые модели</span>
                        <span class="agy-md-pill" id="tk-ext-prov-badge">0</span>
                    </div>
                    <div class="agy-row-hint" id="tk-ext-prov-hint">Выберите активное подключение для «Памяти проекта» и «Умного сжатия».</div>
                    <div id="tk-ext-prov-body" class="agy-byok-add-form"></div>
                </div>

                <div class="agy-section-card" id="tk-byok-main-card" style="display:none;">
                    <div class="agy-slider-head">
                        <span class="agy-sec-title-wrap"><span class="agy-section-title" id="tk-sec-byok">Google Gemini API · лимиты</span></span>
                        <span class="agy-md-pill" id="tk-byok-pill">0 / день</span>
                    </div>

                    <div class="agy-byok-quota-wrap" id="tk-byok-quota-wrap" style="display:none;">
                        <div class="agy-vec-status-row">
                            <span class="agy-vec-dot ready" id="tk-byok-dot"></span>
                            <span class="agy-vec-status-txt" id="tk-byok-quota-txt">0 req today</span>
                        </div>
                        <div class="agy-vec-bar-wrap">
                            <div class="agy-vec-bar-fill agy-byok-bar-fill" id="tk-byok-bar-fill" style="width:0%;"></div>
                        </div>
                    </div>

                    <div class="agy-byok-keys-list" id="tk-byok-keys-list"></div>

                    <div class="agy-byok-models-wrap" id="tk-byok-models-wrap" style="display:none;"></div>

                    <div class="agy-byok-tip-box" id="tk-byok-multiproj-tip" style="display:none;"></div>

                    <details id="tk-byok-logs-details" style="display:none;margin-top:4px;">
                        <summary class="agy-adv-summary" id="tk-byok-logs-summary" style="font-size:10.5px;">Последние запросы ▾</summary>
                        <div id="tk-byok-logs-list" style="display:flex;flex-direction:column;gap:3px;margin-top:5px;font-size:10px;font-family:ui-monospace,Consolas,monospace;color:var(--muted-foreground,#9aa3b2);"></div>
                    </details>
                </div>

                <details class="agy-section-card agy-adv-details" id="tk-byok-pool-cfg" style="display:none;">
                    <summary class="agy-adv-summary" id="tk-byok-adv-summary">Расширенные настройки ▾</summary>
                    <div class="agy-byok-add-form" style="margin-top:8px;">
                        <div class="agy-byok-cfg-block">
                            <div class="agy-slider-head">
                                <span class="update-toggle-label" id="tk-lbl-byok-cap-title">Decision 1: лимит / ключ</span>
                                <span class="agy-width-cur" id="tk-val-byok-cap">9,500 / day</span>
                            </div>
                            <div class="agy-seg-group" id="tk-seg-byok-cap">
                                <button type="button" class="agy-seg-btn" data-cap="5000">5k</button>
                                <button type="button" class="agy-seg-btn active" data-cap="9500">9.5k</button>
                                <button type="button" class="agy-seg-btn" data-cap="25000">25k</button>
                                <button type="button" class="agy-seg-btn" data-cap="100000">100k</button>
                            </div>
                            <span class="agy-row-hint" id="tk-hint-byok-cap">Soft cap for gemini-decision-1 (keeps 500 reserve out of 10,000 free RPD)</span>
                        </div>

                        <div class="agy-byok-cfg-block agy-row-divider" id="tk-byok-rot-block" style="display:none;">
                            <span class="update-toggle-label" id="tk-lbl-byok-rot">Switching between keys</span>
                            <div class="agy-seg-group agy-vec-seg" id="tk-seg-byok-rot">
                                <button type="button" class="agy-seg-btn active" data-rot="failover" id="tk-byok-rot-fail">Failover</button>
                                <button type="button" class="agy-seg-btn" data-rot="round-robin" id="tk-byok-rot-rr">Round-robin</button>
                            </div>
                            <span class="agy-row-hint" id="tk-hint-byok-rot">Uses 1st key until limit/error, then switches to backup</span>
                        </div>

                        <div class="update-toggle-row agy-row-divider" id="tk-row-twophase">
                            <div class="agy-row-text">
                                <span class="update-toggle-label" id="tk-lbl-twophase">Точный 2-фазный разбор</span>
                                <span class="agy-row-hint" id="tk-hint-twophase">Сначала отделяет темы и подтверждения, затем аккуратно упаковывает факты</span>
                            </div>
                            <div class="update-toggle-switch active" id="tk-sw-twophase" role="switch" aria-checked="true">
                                <div class="update-toggle-knob"></div>
                            </div>
                        </div>
                    </div>
                </details>

                <div class="agy-section-card agy-byok-ex-card" id="tk-byok-examples-card">
                    <button type="button" class="agy-byok-ex-toggle" id="tk-byok-ex-toggle" aria-expanded="false">
                        <span class="agy-row-text" style="text-align:left;">
                            <span class="update-toggle-label" id="tk-lbl-byok-ex-title">Not just search: prompt examples</span>
                            <span class="agy-row-hint" id="tk-hint-byok-ex-sub">Any agent uses gemini_decide (0 output tokens)</span>
                        </span>
                        <span class="agy-byok-ex-chev" id="tk-byok-ex-chev">▾</span>
                    </button>
                    <div class="agy-byok-ex-list" id="tk-byok-ex-list" style="display:none;">
                        <button type="button" class="agy-byok-ex-btn" data-ex="1">
                            <span class="agy-byok-ex-name" id="tk-byok-ex-1">Ask agent what fits this project</span>
                            <span class="agy-byok-ex-copy" data-copy-badge="1">Copy</span>
                        </button>
                        <button type="button" class="agy-byok-ex-btn" data-ex="2">
                            <span class="agy-byok-ex-name" id="tk-byok-ex-2">Audit git diff in 1 pass</span>
                            <span class="agy-byok-ex-copy" data-copy-badge="2">Copy</span>
                        </button>
                        <button type="button" class="agy-byok-ex-btn" data-ex="3">
                            <span class="agy-byok-ex-name" id="tk-byok-ex-3">Visual QA on a UI screenshot</span>
                            <span class="agy-byok-ex-copy" data-copy-badge="3">Copy</span>
                        </button>
                        <button type="button" class="agy-byok-ex-btn" data-ex="4">
                            <span class="agy-byok-ex-name" id="tk-byok-ex-4">Checklist over PDF / document</span>
                            <span class="agy-byok-ex-copy" data-copy-badge="4">Copy</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- TAB 4: MODULES -->
            <div class="agy-tab-pane" id="agy-pane-modules">
                <div class="agy-section-card">
                    <div class="agy-slider-head" style="margin-bottom:2px;">
                        <span class="agy-section-title" id="tk-sec-mod-list">Modules</span>
                        <span class="agy-md-pill" id="tk-cm-mode-pill" style="font-size:10px;">…</span>
                    </div>
                    <div class="agy-mod-stats" id="tk-cm-stats" style="margin-bottom:6px;opacity:0.75;">Loading…</div>
                    <div id="tk-modules-list"></div>
                    <div class="agy-mod-msg" id="tk-cm-msg" style="display:none;margin-top:6px;"></div>
                </div>
                <div class="agy-section-card" id="tk-cm-apps-card" style="display:none;">
                    <div class="agy-slider-head" style="margin-bottom:3px;gap:6px;">
                        <span class="agy-section-title" id="tk-sec-mod-apps" style="margin-bottom:0;">CrossMem in Codex &amp; Claude</span>
                        <button type="button" class="agy-cm-star-pill" id="tk-cm-star-btn" title="github.com/WiseYaroslav28/crossmem"><span style="color:#fbbf24;display:inline-flex;">${AGY_TOP_ICONS.star}</span><span id="tk-cm-star-lbl">Star CrossMem</span><span style="opacity:0.7;">↗</span></button>
                    </div>
                    <div class="agy-row-hint" id="tk-hint-mod-apps" style="margin-bottom:6px;">Install shared memory, &lt;50ms search, Bookmarks &amp; 5h/1w Quota HUD in 1 click (zero binary patching).</div>
                    <div id="tk-cm-apps-list"></div>
                </div>
            </div>

            <!-- TAB 5: UPDATES & INFO -->
            <div class="agy-tab-pane" id="agy-pane-updates">
                <div class="agy-section-card agy-status-card">
                    <div class="agy-upd-head">
                        <div class="agy-upd-head-left">
                            <div class="agy-upd-title-row">
                                <span class="agy-upd-dot" id="update-status-dot"></span>
                                <span class="update-popup-title" id="update-popup-title">Up to date</span>
                            </div>
                            <div class="agy-upd-meta" id="update-popup-meta">v${currentLocalVersion}</div>
                        </div>
                        <div class="update-version-badge" id="update-version-badge">v${currentLocalVersion}</div>
                    </div>
                    <div class="update-popup-desc" id="update-popup-desc">${latestGithubChangelog}</div>
                    <div style="display:flex;justify-content:flex-end;margin:-4px 0 6px;">
                        <button type="button" id="update-all-releases-btn" style="background:none;border:none;padding:0;color:rgba(125,211,252,0.9);font-size:10.5px;font-weight:700;cursor:pointer;text-decoration:none;">All releases ↗</button>
                    </div>
                    <div class="agy-upd-btn-pair">
                        <button type="button" class="update-action-btn secondary" id="update-check-install-btn">${AGY_TOP_ICONS.refresh}<span id="update-check-install-lbl">Check updates</span></button>
                        <button type="button" class="update-action-btn secondary agy-restart-btn" id="update-restart-action-btn">${AGY_TOP_ICONS.power}<span id="update-restart-lbl">Restart</span></button>
                    </div>
                </div>

                <div class="agy-section-card agy-autoupd-card">
                    <div class="update-toggle-row" id="update-autoupdate-row">
                        <div class="agy-row-text">
                            <span class="agy-sec-title-wrap"><span class="update-toggle-label" id="update-autoupdate-label">Auto-update from GitHub</span><button type="button" class="agy-sec-help-btn" data-guide-section="info" aria-label="Help">?</button></span>
                            <span class="agy-row-hint" id="update-autoupdate-hint">Silently install new releases</span>
                        </div>
                        <div class="update-toggle-switch ${autoUpdateEnabled ? 'active' : ''}" id="update-autoupdate-switch" role="switch" aria-checked="${autoUpdateEnabled}">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                    <div class="update-toggle-row" id="update-beta-channel-row" style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.14);">
                        <div class="agy-row-text">
                            <span class="agy-sec-title-wrap"><span class="update-toggle-label" id="update-beta-channel-label">${betaChText('lbl')}</span><span class="agy-md-pill" style="background:rgba(251,191,36,0.14);color:#fbbf24;border-color:rgba(251,191,36,0.38);">BETA</span></span>
                            <span class="agy-row-hint" id="update-beta-channel-hint">${betaChText('hint')}</span>
                        </div>
                        <div class="update-toggle-switch ${updateChannel === 'beta' ? 'active' : ''}" id="update-beta-channel-switch" role="switch" aria-checked="${updateChannel === 'beta'}">
                            <div class="update-toggle-knob"></div>
                        </div>
                    </div>
                </div>

                <div class="agy-section-card agy-diag-card" id="agy-diag-card">
                    <div class="agy-diag-head">
                        <span class="agy-diag-title-wrap">
                            <span class="agy-diag-ico" id="agy-diag-ico" aria-hidden="true">🩺</span>
                            <span class="agy-section-title" id="agy-diag-title" style="margin-bottom:0;">${diagText('title')}</span>
                        </span>
                        <button type="button" class="agy-diag-badge ok" id="agy-diag-badge-btn">
                            <span id="agy-diag-badge-lbl">${diagText('ok')}</span><span>▾</span>
                        </button>
                    </div>
                    <div class="agy-row-hint" id="agy-diag-sub" style="margin-bottom:7px;">${diagText('sub')}</div>
                    <div class="agy-diag-list" id="agy-diag-list" style="display:none;"></div>
                    <div class="agy-diag-actions">
                        <button type="button" class="update-action-btn secondary agy-diag-btn" id="agy-diag-run-btn">${diagText('run')}</button>
                        <button type="button" class="update-action-btn secondary agy-diag-btn" id="agy-diag-repair-btn">${diagText('repair')}</button>
                        <button type="button" class="update-action-btn secondary agy-diag-btn" id="agy-diag-report-btn">${diagText('report')}</button>
                    </div>
                    <div class="agy-diag-status-msg" id="agy-diag-status-msg" style="display:none;"></div>
                    <div class="agy-diag-report-box" id="agy-diag-report-box" style="display:none;">
                        <div class="agy-diag-privacy" id="agy-diag-privacy">🔒 ${diagText('privacy')}</div>
                        <input type="text" class="agy-diag-note-inp" id="agy-diag-note-inp" placeholder="${diagText('notePh')}" />
                        <div class="agy-diag-preview" id="agy-diag-preview"></div>
                        <div class="agy-diag-actions">
                            <button type="button" class="update-action-btn primary agy-diag-btn" id="agy-diag-send-btn">${diagText('sendDirect')}</button>
                            <button type="button" class="update-action-btn secondary agy-diag-btn" id="agy-diag-gh-btn">${diagText('openGithub')}</button>
                            <button type="button" class="update-action-btn secondary agy-diag-btn" id="agy-diag-copy-btn">${diagText('copyReport')}</button>
                        </div>
                    </div>
                </div>

                <div class="agy-community-block">
                    <button type="button" class="agy-wrapped-btn" id="update-wrapped-action-btn">
                        <span class="agy-wrapped-left">
                            <span class="agy-wrapped-icon" aria-hidden="true">${AGY_TOP_ICONS.sparkle}</span>
                            <span class="agy-wrapped-text">
                                <span class="agy-wrapped-title" id="update-wrapped-lbl">Wrapped 2026</span>
                                <span class="agy-wrapped-sub" id="update-wrapped-sub">Your local year in review · 1080×1920 PNG</span>
                            </span>
                        </span>
                        <span class="agy-feedback-arrow">↗</span>
                    </button>
                    <div class="agy-community-grid">
                        <button type="button" class="agy-comm-btn" id="update-star-action-btn"><span style="color:#fbbf24;display:inline-flex;">${AGY_TOP_ICONS.star}</span><span id="update-star-lbl">GitHub Star</span></button>
                        <button type="button" class="agy-comm-btn" id="update-support-action-btn"><span style="color:#a78bfa;display:inline-flex;">${AGY_TOP_ICONS.heart}</span><span id="update-support-lbl">Support</span></button>
                    </div>
                    <button type="button" class="agy-feedback-link" id="update-whatsnew-action-btn">
                        <span class="agy-feedback-left"><span style="color:#34d399;display:inline-flex;">${AGY_TOP_ICONS.sparkle}</span><span id="update-whatsnew-lbl">What's new</span></span>
                        <span class="agy-md-pill" style="background:rgba(16,185,129,0.16);color:#6ee7b7;border-color:rgba(52,211,153,0.4);">NEW</span>
                    </button>
                    <button type="button" class="agy-feedback-link" id="update-guide-action-btn">
                        <span class="agy-feedback-left">${AGY_TOP_ICONS.book}<span id="update-guide-lbl">Full guide &amp; What's new</span></span>
                        <span class="agy-feedback-arrow">↗</span>
                    </button>
                    <button type="button" class="agy-feedback-link" id="update-tour-action-btn">
                        <span class="agy-feedback-left">${AGY_TOP_ICONS.compass}<span id="update-tour-lbl">Quick interface tour</span></span>
                        <span class="agy-md-pill" id="update-tour-badge">7 steps</span>
                    </button>
                    <button type="button" class="agy-feedback-link" id="update-lang-action-btn" aria-haspopup="listbox" aria-expanded="false">
                        <span class="agy-feedback-left">${AGY_TOP_ICONS.globe}<span id="update-lang-lbl">Interface language</span></span>
                        <span class="agy-feedback-arrow" id="update-lang-cur-badge">EN ▾</span>
                    </button>
                    <div class="agy-inline-lang-grid" id="agy-inline-lang-grid" style="display:none;"></div>
                    <button type="button" class="agy-feedback-link" id="update-upgrade-action-btn" style="display:none;">
                        <span class="agy-feedback-left">${AGY_TOP_ICONS.sparkle}<span id="update-upgrade-lbl">Google AI Plan / Upgrade</span></span>
                        <span class="agy-feedback-arrow">↗</span>
                    </button>
                    <button type="button" class="agy-feedback-link" id="update-feedback-action-btn">
                        <span class="agy-feedback-left">${AGY_TOP_ICONS.message}<span id="update-feedback-lbl">Suggest feature / Report bug</span></span>
                        <span class="agy-feedback-arrow">↗</span>
                    </button>
                </div>

                <div class="update-popup-footer">
                    <button type="button" class="update-uninstall-link" id="update-uninstall-trigger-btn">${AGY_TOP_ICONS.trash}<span id="update-uninstall-lbl">Uninstall toolkit…</span></button>
                    <div class="update-uninstall-confirm" id="update-uninstall-confirm-box" style="display: none;">
                        <div class="update-uninstall-warn" id="update-uninstall-warn-text"></div>
                        <div class="update-uninstall-btn-row">
                            <button type="button" class="update-action-btn danger-btn" id="update-uninstall-confirm-btn">Yes, uninstall</button>
                            <button type="button" class="update-action-btn secondary" id="update-uninstall-cancel-btn">Cancel</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const style = document.createElement('style');
    style.id = 'antigravity-lang-switcher-style';
    style.innerHTML = `
        .agy-popup-backdrop {
            position: fixed;
            inset: 0;
            z-index: 6499;
            background: transparent;
            -webkit-app-region: no-drag;
            display: none;
        }
        .agy-popup-backdrop.active { display: block; }
        .topbar-controls-wrapper {
            position: fixed;
            top: 6px;
            right: 210px;
            height: 28px;
            z-index: 6490;
            display: flex;
            align-items: center;
            gap: 4px;
            font-family: inherit;
            -webkit-app-region: no-drag;
            user-select: none;
            opacity: 0;
            pointer-events: none;
            transition: none !important;
        }
        .topbar-controls-wrapper.agy-topbar-ready {
            opacity: 1;
            pointer-events: auto;
            transition: opacity 0.14s ease !important;
        }
        .topbar-controls-wrapper.show-popup { z-index: 6500; }

        .lang-switcher {
            display: flex;
            align-items: center;
            height: 28px;
            box-sizing: border-box;
            -webkit-app-region: no-drag;
            pointer-events: auto;
            background: var(--secondary, rgba(128, 128, 128, 0.06));
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.28)));
            border-radius: 9999px;
            padding: 2px;
            gap: 1px;
            font-size: 11px;
            line-height: 1;
            color: var(--secondary-foreground, var(--muted-foreground, #64748b));
            transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
        }
        .lang-switcher:hover {
            border-color: var(--glass-border, var(--border, rgba(128, 128, 128, 0.35)));
        }
        .lang-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            height: 100%;
            min-width: 28px;
            box-sizing: border-box;
            -webkit-app-region: no-drag;
            pointer-events: auto;
            padding: 0 7px;
            border-radius: 9999px;
            cursor: pointer;
            font-weight: 500;
            line-height: 1;
            letter-spacing: 0.01em;
            transition: background-color 0.15s ease, color 0.15s ease;
        }
        .lang-btn.lang-caret-btn {
            min-width: 24px;
            padding: 0 6px;
            font-size: 10.5px;
            opacity: 0.88;
        }
        .lang-btn > span {
            display: inline-block;
            line-height: 1;
            transform: translateY(0.5px);
            pointer-events: none;
        }
        .lang-btn.active {
            background: var(--secondary, rgba(128, 128, 128, 0.18));
            color: var(--foreground, #e8eaed);
            font-weight: 600;
        }
        .lang-btn:hover:not(.active) {
            background: var(--muted, rgba(128, 128, 128, 0.08));
            color: var(--secondary-foreground, var(--foreground));
        }

        /* 12-Language Dropdown (same proven fixed top-z stacking as #agy-ctx-popover) */
        .agy-lang-dropdown {
            position: fixed;
            inset: auto;
            margin: 0;
            top: 40px;
            right: auto;
            left: 16px;
            width: 228px;
            height: auto;
            box-sizing: border-box;
            max-height: min(420px, calc(100vh - 60px));
            overflow-y: auto;
            overscroll-behavior: contain;
            background: var(--popover, var(--card, var(--background, #1c1d22)));
            border: 1px solid var(--card-border, var(--border, #3c4043));
            border-radius: 12px;
            padding: 6px;
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.22);
            color: var(--foreground, #e8eaed);
            z-index: 2147483646;
            display: none;
            flex-direction: column;
            gap: 2px;
            font-family: inherit;
            backdrop-filter: blur(16px);
            -webkit-app-region: no-drag;
            pointer-events: auto;
            user-select: none;
        }
        .agy-lang-dropdown.open { display: flex !important; visibility: visible !important; opacity: 1 !important; }
        .agy-lang-drop-title {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--muted-foreground, #9aa0a6);
            padding: 4px 8px 6px;
        }
        .agy-lang-option {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
            box-sizing: border-box;
            padding: 6px 8px;
            border: none;
            border-radius: 7px;
            background: transparent;
            color: var(--foreground, #e8eaed);
            font-size: 11.5px;
            cursor: pointer;
            text-align: left;
            transition: background 0.12s ease;
        }
        .agy-lang-option:hover { background: var(--secondary, rgba(128, 128, 128, 0.14)); }
        .agy-lang-option.selected {
            background: var(--secondary, rgba(128, 128, 128, 0.22));
            font-weight: 600;
        }
        .agy-lang-opt-left {
            display: flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
        }
        .agy-lang-code-tag {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 26px;
            padding: 2px 4px;
            border-radius: 5px;
            background: var(--muted, rgba(128, 128, 128, 0.14));
            color: var(--muted-foreground, #9aa0a6);
            font-size: 9.5px;
            font-weight: 700;
        }
        .agy-lang-option.selected .agy-lang-code-tag {
            background: rgba(16, 185, 129, 0.18);
            color: #34d399;
        }
        .agy-lang-os-badge {
            font-size: 9px;
            padding: 1px 5px;
            border-radius: 9999px;
            background: rgba(99, 102, 241, 0.16);
            color: #a5b4fc;
            font-weight: 600;
        }
        .agy-lang-check {
            color: #34d399;
            font-size: 11px;
            font-weight: 700;
        }
        .agy-inline-lang-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 4px;
            padding: 6px;
            border-radius: 9px;
            background: rgba(128, 128, 128, 0.08);
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.22)));
            margin: 2px 0 4px;
        }
        .agy-inline-lang-pill {
            display: flex; align-items: center; justify-content: space-between; gap: 5px;
            border: 1px solid transparent; border-radius: 7px; padding: 5px 7px;
            background: transparent; color: var(--foreground, #e8eaed);
            font-size: 11px; cursor: pointer; text-align: left; font-family: inherit;
        }
        .agy-inline-lang-pill:hover { background: var(--secondary, rgba(128, 128, 128, 0.16)); }
        .agy-inline-lang-pill.selected {
            background: rgba(16, 185, 129, 0.16);
            border-color: rgba(52, 211, 153, 0.35);
            color: #34d399;
            font-weight: 600;
        }

        /* Settings Sliders Button (2-line Control Center style, 1-in-1 with CrossMem) */
        .version-status-btn {
            position: relative;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            background: var(--secondary, rgba(128, 128, 128, 0.09));
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.30)));
            border-radius: 9999px;
            color: var(--secondary-foreground, var(--foreground, #64748b));
            cursor: pointer;
            transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, opacity 0.15s ease;
            padding: 0;
            box-sizing: border-box;
            flex-shrink: 0;
        }
        .version-status-btn:hover {
            border-color: var(--glass-border, var(--border, rgba(128, 128, 128, 0.45)));
            background: var(--secondary, rgba(128, 128, 128, 0.18));
            color: var(--foreground, #e8eaed);
        }
        .topbar-controls-wrapper.show-popup .version-status-btn {
            background: rgba(16, 185, 129, 0.14);
            border-color: rgba(52, 211, 153, 0.48);
            color: #34d399;
        }
        .version-status-btn .agy-settings-svg {
            pointer-events: none;
            display: block;
        }
        .agy-info-dot {
            display: none;
            position: absolute;
            top: 3px;
            right: 3px;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            pointer-events: none;
            transition: background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
        }
        .version-status-btn.state-attention {
            border-color: rgba(251, 191, 36, 0.48);
        }
        .version-status-btn.state-attention .agy-info-dot {
            display: block;
            background-color: #fbbf24;
            box-shadow: 0 0 6px rgba(251, 191, 36, 0.95);
            animation: agy-dot-blink 1.2s infinite alternate;
        }
        .version-status-btn.state-error {
            border-color: rgba(248, 113, 113, 0.72);
            color: #fca5a5;
        }
        .version-status-btn.state-error .agy-info-dot {
            display: block;
            background-color: #ef4444;
            box-shadow: 0 0 8px rgba(239, 68, 68, 0.95);
            animation: agy-dot-blink 0.85s infinite alternate;
        }
        .agy-diag-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px; }
        .agy-diag-title-wrap { display: inline-flex; align-items: center; gap: 5px; }
        .agy-diag-ico { font-size: 13px; line-height: 1; }
        .agy-diag-badge {
            appearance: none; display: inline-flex; align-items: center; gap: 5px;
            padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; cursor: pointer;
            border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(148, 163, 184, 0.10); color: inherit;
        }
        .agy-diag-badge.ok { color: #34d399; border-color: rgba(52, 211, 153, 0.42); background: rgba(16, 185, 129, 0.14); }
        .agy-diag-badge.warn { color: #fbbf24; border-color: rgba(251, 191, 36, 0.45); background: rgba(251, 191, 36, 0.13); }
        .agy-diag-badge.error { color: #f87171; border-color: rgba(248, 113, 113, 0.50); background: rgba(248, 113, 113, 0.16); }
        .agy-diag-list { display: flex; flex-direction: column; gap: 5px; margin-bottom: 8px; }
        .agy-diag-item {
            display: flex; align-items: flex-start; gap: 7px; padding: 6px 8px; border-radius: 8px;
            border: 1px solid rgba(148, 163, 184, 0.18); background: rgba(148, 163, 184, 0.06);
            font-size: 11px; line-height: 1.35;
        }
        .agy-diag-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 7px; margin-top: 4px; background: #94a3b8; }
        .agy-diag-dot.ok { background: #34d399; }
        .agy-diag-dot.warn { background: #fbbf24; }
        .agy-diag-dot.error { background: #ef4444; box-shadow: 0 0 6px rgba(239, 68, 68, 0.8); }
        .agy-diag-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .agy-diag-btn { flex: 1 1 auto; padding: 5px 8px !important; font-size: 11px !important; min-width: 0; }
        .agy-diag-status-msg { margin-top: 6px; font-size: 11px; line-height: 1.35; color: #34d399; }
        .agy-diag-report-box {
            margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(148, 163, 184, 0.18);
            display: flex; flex-direction: column; gap: 6px;
        }
        .agy-diag-privacy { font-size: 10.6px; color: #34d399; line-height: 1.35; }
        .agy-diag-note-inp {
            width: 100%; box-sizing: border-box; height: 28px; padding: 0 8px; border-radius: 7px;
            border: 1px solid rgba(148, 163, 184, 0.25); background: rgba(0, 0, 0, 0.22);
            color: inherit; font: 500 11.2px/1 inherit; outline: none;
        }
        .agy-diag-preview {
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: 10px; line-height: 1.36; max-height: 130px; overflow-y: auto;
            padding: 6px 7px; border-radius: 7px; white-space: pre-wrap; word-break: break-word;
            border: 1px solid rgba(148, 163, 184, 0.20); background: rgba(0, 0, 0, 0.26);
        }
        .version-status-btn.state-checking .agy-info-dot {
            display: block;
            background-color: #60a5fa;
            box-shadow: 0 0 6px #60a5fa;
            animation: agy-dot-blink 0.5s infinite alternate;
        }
        @keyframes agy-dot-blink {
            0% { transform: scale(0.75); opacity: 0.55; }
            100% { transform: scale(1.18); opacity: 1; }
        }

        /* Unified 4-Tab Toolkit Popup (v3.8.0 Compact Native Design System) */
        .update-popup {
            position: fixed;
            top: 40px;
            left: 16px;
            width: 372px;
            max-width: calc(100vw - 24px);
            box-sizing: border-box;
            max-height: calc(100vh - 54px);
            overflow-y: auto;
            background: var(--card, var(--background, #1c1d22));
            border: 1px solid var(--card-border, var(--border, #34373e));
            border-radius: 14px;
            padding: 13px;
            box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42), 0 2px 8px rgba(0, 0, 0, 0.18);
            color: var(--foreground, #e8eaed);
            display: none;
            flex-direction: column;
            gap: 10px;
            z-index: 1000000;
            backdrop-filter: blur(16px);
        }
        .update-popup.warn-mode { border-color: rgba(245, 158, 11, 0.55); }
        .topbar-controls-wrapper.show-popup .update-popup { display: flex !important; }
        .update-popup-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-brand-wrap {
            display: flex;
            align-items: center;
            gap: 9px;
            min-width: 0;
        }
        .agy-brand-icon {
            width: 26px;
            height: 26px;
            border-radius: 8px;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.18));
            color: var(--foreground, #e8eaed);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .agy-brand-text {
            display: flex;
            flex-direction: column;
            min-width: 0;
        }
        .agy-brand-title {
            font-size: 13px;
            font-weight: 700;
            line-height: 1.2;
            color: var(--foreground, #e8eaed);
            letter-spacing: -0.01em;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .agy-brand-sub {
            font-size: 11px;
            line-height: 1.2;
            color: var(--muted-foreground, #9aa0a6);
            font-variant-numeric: tabular-nums;
            margin-top: 1px;
        }
        .update-popup-close {
            width: 24px;
            height: 24px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 11.5px;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            border-radius: 6px;
            flex-shrink: 0;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .update-popup-close:hover {
            color: var(--foreground, #ffffff);
            background: var(--secondary, rgba(128,128,128,0.18));
        }

        .agy-tabs-row {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 3px;
            padding: 3px;
            background: var(--secondary, rgba(128, 128, 128, 0.12));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.16));
            border-radius: 10px;
        }
        .agy-tab-btn {
            position: relative;
            border: none;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-family: inherit;
            font-size: 10.5px;
            font-weight: 600;
            padding: 6px 4px;
            border-radius: 7px;
            cursor: pointer;
            display: inline-flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            transition: background 0.15s ease, color 0.15s ease;
        }
        .agy-tab-btn:hover:not(.active) { color: var(--foreground, #e8eaed); }
        .agy-tab-btn.active {
            background: var(--card, var(--background, #282a30));
            color: var(--foreground, #ffffff);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.24);
        }
        .agy-tab-btn { font-size: 10.5px; padding: 5px 4px; gap: 3px; }
        .agy-mod-pill { font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 999px; background: rgba(129,140,248,0.16); color: #a5b4fc; border: 1px solid rgba(129,140,248,0.32); }
        .agy-mod-stats { font-size: 11px; color: var(--muted-foreground, #9aa0a6); margin: 4px 0 8px; line-height: 1.4; }
        .agy-mod-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .agy-mod-msg { font-size: 11px; margin-top: 6px; color: #34d399; }
        .agy-mod-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 0; border-top: 1px solid rgba(128,128,128,0.15); }
        .agy-mod-item:first-child { border-top: none; padding-top: 2px; }
        .agy-mod-item-title { font-size: 12px; font-weight: 600; color: var(--foreground, #e8eaed); }
        .agy-mod-item-desc { font-size: 10.5px; color: var(--muted-foreground, #9aa0a6); line-height: 1.3; margin-top: 1px; }
        .agy-mod-app-btn { border: 1px solid rgba(128,128,128,0.3); background: transparent; color: var(--foreground, #e8eaed); font-size: 10.5px; padding: 3px 8px; border-radius: 6px; cursor: pointer; white-space: nowrap; transition: border-color .14s, background .14s; }
        .agy-mod-app-btn:hover { border-color: #818cf8; }
        .agy-mod-app-btn.primary { border-color: rgba(52, 211, 153, 0.45); background: rgba(16, 185, 129, 0.14); color: #34d399; font-weight: 600; }
        .agy-mod-app-btn.primary:hover { background: rgba(16, 185, 129, 0.24); border-color: rgba(52, 211, 153, 0.7); }
        .agy-mod-item.stacked { flex-direction: column; align-items: stretch; gap: 5px; }
        .agy-mod-app-actions { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; flex-wrap: wrap; }
        .agy-cm-star-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 999px; border: 1px solid rgba(251, 191, 36, 0.34); background: rgba(251, 191, 36, 0.10); color: #fde68a; font-size: 10px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: background .14s, border-color .14s; }
        .agy-cm-star-pill:hover { background: rgba(251, 191, 36, 0.20); border-color: rgba(251, 191, 36, 0.62); }
        .agy-cm-star-pill svg { width: 11px; height: 11px; }
        .agy-cm-guide-toggle { width: 100%; display: flex; align-items: center; justify-content: space-between; margin-top: 8px; padding: 5px 8px; border-radius: 7px; border: 1px solid rgba(148,163,184,0.18); background: rgba(255,255,255,0.025); color: var(--foreground, #e8eaed); font-size: 10.5px; font-weight: 600; cursor: pointer; }
        .agy-cm-guide-toggle:hover { border-color: rgba(129,140,248,0.45); }
        .agy-cm-guide-body { margin-top: 6px; padding: 8px 9px; border-radius: 8px; border: 1px solid rgba(52, 211, 153, 0.24); background: rgba(16, 185, 129, 0.05); display: flex; flex-direction: column; gap: 6px; font-size: 10.5px; line-height: 1.42; color: var(--muted-foreground, #cbd5e1); }
        .agy-cm-guide-code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 9.8px; padding: 5px 7px; border-radius: 6px; background: rgba(0,0,0,0.28); border: 1px solid rgba(148,163,184,0.18); color: #a7f3d0; word-break: break-all; user-select: all; }
        .agy-cm-guide-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; margin-top: 2px; }
        .agy-tab-dot {
            display: none;
            position: absolute;
            top: 5px;
            right: 10px;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #34d399;
        }
        .agy-tab-dot.show { display: inline-block; }

        .agy-tab-pane {
            display: none;
            flex-direction: column;
            gap: 10px;
        }
        .agy-tab-pane.active { display: flex; }

        .agy-section-card {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 11px 12px;
            border-radius: 11px;
            background: var(--secondary, rgba(128, 128, 128, 0.09));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.16));
        }
        .agy-autoupd-card { padding: 9px 12px; }
        .agy-section-title {
            font-size: 10.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-card-head-row { padding: 0 !important; }
        .agy-card-head-row:hover { background: transparent !important; }
        .agy-sub-options {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding-top: 9px;
            border-top: 1px solid var(--border, rgba(128, 128, 128, 0.16));
            transition: opacity 0.16s ease;
        }
        .agy-sub-options.disabled {
            opacity: 0.42;
            pointer-events: none;
        }
        .agy-row-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
            flex: 1;
        }
        .agy-row-hint {
            font-size: 10.5px;
            line-height: 1.3;
            color: var(--muted-foreground, #9aa0a6);
            opacity: 0.82;
        }
        .agy-row-divider {
            padding-top: 9px !important;
            border-top: 1px solid var(--border, rgba(128, 128, 128, 0.16));
            border-radius: 0 !important;
        }
        .agy-row-disabled {
            opacity: 0.52;
            pointer-events: none;
        }
        .agy-slider-block {
            display: flex;
            flex-direction: column;
            gap: 7px;
            padding-top: 2px;
        }
        .agy-slider-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-slider-lbl {
            font-size: 11.5px;
            color: var(--muted-foreground, #9aa0a6);
            font-weight: 500;
        }
        .agy-slider-val {
            font-size: 12px;
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            color: var(--foreground, #e8eaed);
        }
        .agy-range-input {
            -webkit-appearance: none;
            appearance: none;
            width: 100%;
            height: 5px;
            border-radius: 999px;
            background: var(--border, rgba(128, 128, 128, 0.32));
            outline: none;
            cursor: pointer;
            margin: 0;
        }
        .agy-range-input::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 15px;
            height: 15px;
            border-radius: 50%;
            background: var(--foreground, #f8fafc);
            border: 2px solid var(--card, #1c1d22);
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.36);
            cursor: pointer;
            transition: transform 0.12s ease;
        }
        .agy-range-input::-webkit-slider-thumb:hover { transform: scale(1.12); }
        .agy-width-block {
            display: flex;
            flex-direction: column;
            gap: 7px;
        }
        .agy-width-cur {
            font-size: 11px;
            color: var(--muted-foreground, #9aa0a6);
            font-variant-numeric: tabular-nums;
        }
        .agy-seg-group {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 3px;
            padding: 3px;
            border-radius: 8px;
            background: var(--background, rgba(12, 13, 18, 0.5));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.16));
        }
        .agy-seg-btn {
            border: none;
            border-radius: 6px;
            padding: 5px 4px;
            font-family: inherit;
            font-size: 11px;
            font-weight: 600;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            transition: background 0.12s ease, color 0.12s ease;
        }
        .agy-seg-btn:hover:not(.active) { color: var(--foreground, #e8eaed); }
        .agy-seg-btn.active {
            background: var(--card, #282a30);
            color: var(--foreground, #ffffff);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
        }
        .agy-vec-panel {
            display: flex;
            flex-direction: column;
            gap: 7px;
            padding: 8px 9px;
            border-radius: 9px;
            background: var(--background, rgba(12, 13, 18, 0.38));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.16));
        }
        .agy-vec-seg { grid-template-columns: 1fr 1fr; }
        .agy-vec-status-row {
            display: flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
        }
        .agy-vec-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--muted-foreground, #80868b);
            flex-shrink: 0;
        }
        .agy-vec-dot.ready { background: #34d399; }
        .agy-vec-dot.busy { background: #60a5fa; animation: agy-dot-blink 0.6s infinite alternate; }
        .agy-vec-dot.err { background: #f87171; }
        .agy-vec-status-txt {
            font-size: 10.5px;
            line-height: 1.3;
            color: var(--muted-foreground, #9aa0a6);
            font-variant-numeric: tabular-nums;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .agy-vec-bar-wrap {
            width: 100%;
            height: 4px;
            border-radius: 999px;
            background: var(--border, rgba(128, 128, 128, 0.24));
            overflow: hidden;
        }
        .agy-vec-bar-fill {
            height: 100%;
            border-radius: 999px;
            background: linear-gradient(90deg, #60a5fa, #a78bfa);
            transition: width 0.25s ease;
        }
        .agy-vec-actions {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
        }
        .agy-vec-btn {
            flex: 1;
            padding: 5px 8px !important;
            font-size: 11px !important;
        }
        .agy-vec-rm-btn {
            border: none;
            background: transparent;
            color: var(--muted-foreground, #80868b);
            font-family: inherit;
            font-size: 10.5px;
            padding: 4px 6px;
            border-radius: 6px;
            cursor: pointer;
            transition: color 0.14s ease, background 0.14s ease;
            white-space: nowrap;
        }
        .agy-vec-rm-btn:hover { color: #f87171; background: rgba(239, 68, 68, 0.10); }
        .agy-byok-intro {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .agy-byok-desc {
            font-size: 11px !important;
            line-height: 1.42 !important;
            opacity: 0.92 !important;
        }
        .agy-byok-link-btn {
            align-self: flex-start;
            border: none;
            background: transparent;
            padding: 0;
            color: #60a5fa;
            font-family: inherit;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
        }
        .agy-byok-link-btn:hover { text-decoration: underline; }
        .agy-byok-goto-btn {
            flex-shrink: 0;
            padding: 4px 9px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.24));
            background: var(--card, rgba(20, 22, 26, 0.7));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.14s ease;
        }
        .agy-byok-goto-btn:hover { background: var(--onyx-selected, rgba(128, 128, 128, 0.22)); }
        .agy-byok-quota-wrap { display: flex; flex-direction: column; gap: 5px; }
        .agy-byok-bar-fill { background: linear-gradient(90deg, #34d399, #fbbf24); }
        .agy-byok-keys-list { display: flex; flex-direction: column; gap: 5px; }
        .agy-byok-key-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 6px 8px;
            border-radius: 7px;
            background: var(--background, rgba(12, 13, 18, 0.42));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.16));
            font-size: 11px;
        }
        .agy-byok-key-left {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
            overflow: hidden;
        }
        .agy-byok-key-name {
            font-weight: 600;
            color: var(--foreground, #e8eaed);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 84px;
        }
        .agy-byok-key-mask {
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            color: var(--muted-foreground, #9aa0a6);
            font-size: 10.5px;
        }
        .agy-byok-key-right {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
            color: var(--muted-foreground, #9aa0a6);
            font-variant-numeric: tabular-nums;
        }
        .agy-byok-del-btn {
            border: none;
            background: transparent;
            color: var(--muted-foreground, #80868b);
            cursor: pointer;
            padding: 1px 4px;
            border-radius: 4px;
            font-size: 11px;
            line-height: 1;
        }
        .agy-byok-del-btn:hover { color: #f87171; background: rgba(239, 68, 68, 0.12); }
        .agy-byok-models-wrap {
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 7px 8px;
            border-radius: 7px;
            background: var(--background, rgba(12, 13, 18, 0.34));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.14));
        }
        .agy-byok-models-hdr {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 9.8px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: var(--muted-foreground, #9aa0a6);
            margin-bottom: 1px;
        }
        .agy-byok-m-row {
            display: flex;
            flex-direction: column;
            gap: 2px;
            padding: 3px 0;
        }
        .agy-byok-m-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            font-size: 10.6px;
        }
        .agy-byok-m-name {
            display: block;
            flex: 1 1 auto;
            min-width: 0;
            color: var(--foreground, #e8eaed);
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .agy-byok-m-role {
            margin-inline-start: 4px;
            font-size: 9.4px;
            color: var(--muted-foreground, #8e94a0);
            font-weight: 400;
        }
        .agy-byok-m-val {
            flex-shrink: 0;
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            font-size: 10px;
            font-variant-numeric: tabular-nums;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-byok-m-val.active { color: #34d399; font-weight: 600; }
        .agy-byok-m-val.warn { color: #fbbf24; font-weight: 600; }
        .agy-byok-m-val.full { color: #f87171; font-weight: 600; }
        .agy-byok-m-track {
            height: 3px;
            border-radius: 999px;
            background: rgba(148, 163, 184, 0.16);
            overflow: hidden;
        }
        .agy-byok-m-fill {
            height: 100%;
            border-radius: 999px;
            background: #34d399;
            transition: width 0.2s ease;
        }
        .agy-byok-m-fill.warn { background: #fbbf24; }
        .agy-byok-m-fill.full { background: #f87171; }
        .agy-byok-m-grid {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 72px;
            gap: 8px;
            align-items: center;
        }
        .agy-byok-m-col {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
        }
        .agy-byok-m-col-rpm {
            border-inline-start: 1px solid rgba(148, 163, 184, 0.14);
            padding-inline-start: 7px;
        }
        .agy-byok-m-val.rpm-active { color: #60a5fa; font-weight: 600; }
        .agy-byok-m-prog {
            -webkit-appearance: none;
            appearance: none;
            display: block;
            width: 100%;
            height: 3px;
            border: 0 solid;
            border-radius: 1e5px;
            background: rgba(148, 163, 184, 0.16);
            overflow: clip;
            --byok-prog-fill: #34d399;
        }
        .agy-byok-m-prog.has-val::-webkit-progress-value {
            min-width: 3px;
        }
        .agy-byok-m-prog.warn { --byok-prog-fill: #fbbf24; }
        .agy-byok-m-prog.full { --byok-prog-fill: #f87171; }
        .agy-byok-m-prog.rpm { --byok-prog-fill: #60a5fa; }
        .agy-byok-m-prog.rpm.warn { --byok-prog-fill: #fbbf24; }
        .agy-byok-m-prog.rpm.full { --byok-prog-fill: #f87171; }
        .agy-byok-m-prog::-webkit-progress-bar {
            background: transparent;
        }
        .agy-byok-m-prog::-webkit-progress-value {
            background: var(--byok-prog-fill, #34d399);
            border-radius: 1e5px;
            transition: inline-size 0.2s ease;
        }
        .agy-byok-m-prog::-moz-progress-bar {
            background: var(--byok-prog-fill, #34d399);
            border-radius: 1e5px;
            transition: inline-size 0.2s ease;
        }
        .agy-byok-tip-box {
            font-size: 10.1px;
            line-height: 1.38;
            padding: 6px 8px;
            border-radius: 7px;
            background: rgba(16, 185, 129, 0.07);
            border: 1px solid rgba(52, 211, 153, 0.20);
            color: var(--muted-foreground, #b2bcc9);
        }
        .agy-ext-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .agy-ext-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .agy-ext-chips { display: flex; flex-wrap: wrap; gap: 4px; }
        .agy-ext-chip {
            padding: 2px 6px;
            border-radius: 999px;
            font-size: 9.8px;
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            border: 1px solid rgba(96, 165, 250, 0.35);
            background: rgba(96, 165, 250, 0.10);
            color: #93c5fd;
            cursor: pointer;
        }
        .agy-ext-chip:hover { background: rgba(52, 211, 153, 0.22); }
        .agy-adv-details { cursor: default; }
        .agy-adv-summary {
            list-style: none;
            cursor: pointer;
            font-size: 11px;
            font-weight: 600;
            color: var(--muted-foreground, #a1a1aa);
            display: flex;
            align-items: center;
            justify-content: space-between;
            user-select: none;
        }
        .agy-adv-summary::-webkit-details-marker { display: none; }
        .agy-adv-summary:hover { color: var(--foreground, #eef0f6); }
        .agy-conn-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 6px 8px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(148,163,184,0.18));
            background: var(--background, rgba(12,13,18,0.42));
            font-size: 11px;
        }
        .agy-conn-row.active {
            border-color: rgba(52, 211, 153, 0.5);
            background: rgba(16, 185, 129, 0.09);
        }
        .agy-conn-tag {
            font-size: 9.2px;
            padding: 1px 5px;
            border-radius: 4px;
            border: 1px solid var(--border, rgba(148,163,184,0.22));
            color: var(--muted-foreground, #a1a1aa);
            white-space: nowrap;
        }
        .agy-mod-req {
            display: inline-flex;
            align-items: center;
            margin-left: 6px;
            padding: 1px 6px;
            border-radius: 999px;
            font-size: 9.2px;
            font-weight: 600;
            background: rgba(148, 163, 184, 0.14);
            color: var(--muted-foreground, #9ca3af);
        }
        .agy-mod-req.need {
            background: rgba(251, 191, 36, 0.14);
            color: #fbbf24;
            cursor: pointer;
        }
        .agy-mod-req.ok {
            background: rgba(52, 211, 153, 0.13);
            color: #34d399;
        }
        #update-popup-card input[type="checkbox"] { accent-color: #10b981; }
        .agy-byok-add-form { display: flex; flex-direction: column; gap: 7px; }
        .agy-byok-field { display: flex; flex-direction: column; gap: 3px; }
        .agy-byok-field-lbl {
            font-size: 11px;
            font-weight: 600;
            color: var(--foreground, #e8eaed);
        }
        .agy-byok-field-opt {
            font-weight: 500;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-byok-inp {
            width: 100%;
            box-sizing: border-box;
            padding: 6px 8px;
            border-radius: 7px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.24));
            background: var(--background, rgba(12, 13, 18, 0.55));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 11px;
            outline: none;
            min-width: 0;
        }
        .agy-byok-inp:focus { border-color: #60a5fa; }
        #tk-byok-key-inp { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
        .agy-byok-msg {
            font-size: 10.5px;
            line-height: 1.35;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-byok-msg.ok { color: #34d399; }
        .agy-byok-msg.err { color: #f87171; }
        .agy-byok-cfg-block { display: flex; flex-direction: column; gap: 5px; }
        .agy-export-btn {
            width: 100%;
            box-sizing: border-box;
            padding: 9px 12px;
            border-radius: 11px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.2));
            background: var(--secondary, rgba(128, 128, 128, 0.1));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            transition: background 0.15s ease, border-color 0.15s ease;
        }
        .agy-export-btn:hover {
            background: var(--onyx-selected, rgba(128, 128, 128, 0.18));
            border-color: var(--glass-border, rgba(160, 174, 192, 0.35));
        }
        .agy-export-btn:disabled { opacity: 0.6; cursor: wait; }
        .agy-export-left {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            min-width: 0;
            color: var(--foreground, #e8eaed);
        }
        .agy-export-left svg { color: var(--muted-foreground, #9aa0a6); }
        .agy-md-pill {
            padding: 2px 6px;
            border-radius: 5px;
            background: var(--card, rgba(20, 22, 26, 0.7));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.2));
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            font-size: 10.5px;
            color: var(--muted-foreground, #9aa0a6);
            flex-shrink: 0;
        }

        /* Tab 2: Updates & Community */
        .agy-upd-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-upd-head-left {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
        }
        .agy-upd-title-row {
            display: flex;
            align-items: center;
            gap: 7px;
        }
        .agy-upd-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #34d399;
            flex-shrink: 0;
        }
        .update-popup.warn-mode .agy-upd-dot { background: #fbbf24; }
        .update-popup.checking-mode .agy-upd-dot { background: #60a5fa; animation: agy-dot-blink 0.6s infinite alternate; }
        .update-popup-title {
            font-size: 12px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
            line-height: 1.3;
        }
        .agy-upd-meta {
            font-size: 11px;
            color: var(--muted-foreground, #9aa0a6);
            padding-left: 14px;
            font-variant-numeric: tabular-nums;
        }
        .update-version-badge {
            display: inline-block;
            background: var(--card, rgba(20, 22, 26, 0.7));
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            border-radius: 6px;
            padding: 2px 7px;
            font-size: 11px;
            font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
            color: var(--foreground, #e8eaed);
            font-weight: 600;
            flex-shrink: 0;
        }
        .update-popup.warn-mode .update-version-badge { color: #34d399; border-color: rgba(52, 211, 153, 0.34); }
        .update-popup-desc {
            font-size: 11.5px;
            line-height: 1.48;
            color: var(--muted-foreground, #9aa0a6);
            max-height: 84px;
            overflow-y: auto;
            white-space: pre-line;
        }
        .agy-upd-btn-pair {
            display: flex;
            align-items: center;
            gap: 7px;
            padding-top: 2px;
        }
        .update-action-btn {
            flex: 1;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            font-family: inherit;
            background: var(--card, #282a30);
            color: var(--foreground, #e8eaed);
            border: 1px solid var(--border, rgba(128, 128, 128, 0.22));
            border-radius: 9px;
            padding: 7px 11px;
            font-size: 11.5px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
            white-space: nowrap;
        }
        .update-action-btn:hover {
            background: var(--onyx-selected, rgba(128, 128, 128, 0.22));
            color: var(--foreground, #ffffff);
        }
        .update-action-btn.primary {
            background: #10b981;
            color: #062118;
            border-color: transparent;
            font-weight: 700;
        }
        .update-action-btn.primary:hover { background: #34d399; color: #062118; }
        .agy-restart-btn {
            flex: 0 0 auto;
            color: var(--muted-foreground, #9aa0a6);
        }
        .agy-restart-btn:hover { color: var(--foreground, #ffffff); }
        .update-action-btn:disabled { opacity: 0.6; cursor: wait; }

        .agy-community-block {
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .agy-community-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 7px;
        }
        .agy-comm-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 8px 10px;
            border-radius: 10px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.18));
            background: var(--secondary, rgba(128, 128, 128, 0.1));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 11.5px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease;
            white-space: nowrap;
        }
        .agy-comm-btn:hover {
            background: var(--onyx-selected, rgba(128, 128, 128, 0.18));
            border-color: var(--glass-border, rgba(160, 174, 192, 0.34));
        }
        .agy-wrapped-btn {
            width: 100%;
            box-sizing: border-box;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 9px 11px;
            margin-bottom: 2px;
            border-radius: 12px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.24));
            background: var(--secondary, rgba(128, 128, 128, 0.08));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            text-align: left;
            cursor: pointer;
            transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease, scale 0.14s ease;
        }
        .agy-wrapped-btn.is-seasonal {
            background: linear-gradient(135deg, rgba(56, 189, 248, 0.13) 0%, rgba(168, 85, 247, 0.15) 55%, rgba(163, 230, 53, 0.13) 100%);
            border-color: rgba(168, 85, 247, 0.42);
        }
        .agy-wrapped-btn:hover {
            border-color: rgba(168, 85, 247, 0.72);
            box-shadow: 0 4px 14px rgba(124, 58, 237, 0.18);
        }
        .agy-wrapped-btn:active { scale: 0.98; }
        .agy-wrapped-left {
            display: inline-flex;
            align-items: center;
            gap: 9px;
            min-width: 0;
        }
        .agy-wrapped-icon {
            width: 26px;
            height: 26px;
            border-radius: 8px;
            flex-shrink: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #38bdf8, #a855f7, #84cc16);
            color: #ffffff;
        }
        .agy-wrapped-icon svg { width: 14px; height: 14px; }
        .agy-wrapped-text {
            display: flex;
            flex-direction: column;
            gap: 1px;
            min-width: 0;
        }
        .agy-wrapped-title {
            font-size: 12px;
            font-weight: 700;
            color: var(--foreground, #e8eaed);
            line-height: 1.25;
        }
        .agy-wrapped-sub {
            font-size: 10.5px;
            color: var(--muted-foreground, #9aa0a6);
            line-height: 1.3;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .agy-wrapped-sub.is-notice {
            white-space: normal;
            overflow: visible;
            text-overflow: unset;
            color: #d97706;
        }
        .agy-feedback-link {
            width: 100%;
            box-sizing: border-box;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 10px;
            border-radius: 9px;
            border: 1px solid transparent;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-family: inherit;
            font-size: 11.5px;
            font-weight: 500;
            cursor: pointer;
            transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
        }
        .agy-feedback-link:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.1));
            border-color: var(--border, rgba(128, 128, 128, 0.16));
            color: var(--foreground, #e8eaed);
        }
        .agy-feedback-left {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
        }
        .agy-byok-ex-card { padding: 8px 10px; gap: 6px; }
        .agy-byok-ex-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
            border: none;
            background: transparent;
            color: inherit;
            font-family: inherit;
            padding: 2px 0;
            cursor: pointer;
        }
        .agy-byok-ex-chev {
            font-size: 12px;
            color: var(--muted-foreground, #64748b);
            transition: transform 0.16s ease;
            flex-shrink: 0;
        }
        .agy-byok-ex-toggle[aria-expanded="true"] .agy-byok-ex-chev {
            transform: rotate(180deg);
        }
        .agy-byok-ex-list {
            display: flex;
            flex-direction: column;
            gap: 5px;
            padding-top: 6px;
            border-top: 1px solid var(--border, rgba(128, 128, 128, 0.16));
        }
        .agy-byok-ex-btn {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
            padding: 6px 8px;
            border-radius: 7px;
            border: 1px solid var(--card-border, var(--border, rgba(128, 128, 128, 0.22)));
            background: var(--card, var(--background, rgba(128, 128, 128, 0.08)));
            color: var(--foreground, #e8eaed);
            font-family: inherit;
            font-size: 11px;
            font-weight: 500;
            cursor: pointer;
            text-align: left;
            transition: border-color 0.14s ease, background 0.14s ease;
        }
        .agy-byok-ex-btn:hover {
            border-color: rgba(16, 185, 129, 0.55);
            background: rgba(16, 185, 129, 0.10);
        }
        .agy-byok-ex-name {
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .agy-byok-ex-copy {
            flex-shrink: 0;
            font-size: 10px;
            font-weight: 600;
            padding: 1px 6px;
            border-radius: 5px;
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            color: var(--secondary-foreground, var(--muted-foreground, #64748b));
        }
        .agy-byok-ex-btn.copied .agy-byok-ex-copy {
            background: rgba(16, 185, 129, 0.18);
            color: #10b981;
        }

        .agy-feedback-arrow { opacity: 0.7; font-size: 11px; flex-shrink: 0; }

        .update-popup-footer {
            display: flex;
            flex-direction: column;
            gap: 6px;
            padding-top: 8px;
            border-top: 1px solid var(--border, rgba(128, 128, 128, 0.16));
        }
        .update-toggle-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 2px 0;
            border-radius: 6px;
            cursor: pointer;
            transition: opacity 0.15s ease;
        }
        .update-toggle-label {
            font-size: 12px;
            color: var(--foreground, #e8eaed);
            font-weight: 500;
            line-height: 1.3;
        }
        .update-toggle-switch {
            position: relative;
            width: 34px;
            height: 19px;
            background: var(--border, #4b5563);
            border-radius: 999px;
            transition: background-color 0.18s ease, opacity 0.18s ease;
            flex-shrink: 0;
        }
        .update-toggle-switch.active { background: #10b981; }
        .update-toggle-knob {
            position: absolute;
            top: 2px;
            left: 2px;
            width: 15px;
            height: 15px;
            background: #ffffff;
            border-radius: 50%;
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
        }
        .update-toggle-switch.active .update-toggle-knob { transform: translateX(15px); }
        .update-uninstall-link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            align-self: center;
            background: transparent;
            border: none;
            color: var(--muted-foreground, #80868b);
            font-family: inherit;
            font-size: 11px;
            padding: 4px 10px;
            border-radius: 7px;
            cursor: pointer;
            transition: background 0.14s ease, color 0.14s ease;
        }
        .update-uninstall-link:hover { color: #f87171; background: rgba(239, 68, 68, 0.10); }
        .update-uninstall-confirm {
            display: flex;
            flex-direction: column;
            gap: 8px;
            background: rgba(239, 68, 68, 0.08);
            border: 1px solid rgba(239, 68, 68, 0.28);
            border-radius: 9px;
            padding: 9px 10px;
        }
        .update-uninstall-warn { font-size: 11px; line-height: 1.45; color: var(--foreground, #e8eaed); }
        .update-uninstall-btn-row { display: flex; gap: 6px; }
        .update-uninstall-btn-row .update-action-btn { flex: 1; padding: 6px 8px; }
        .update-action-btn.danger-btn { background: #ef4444; color: #ffffff; border-color: transparent; }
        .update-action-btn.danger-btn:hover { background: #dc2626; color: #ffffff; }

        /* Widen Model Selector dropdown beyond native max-w-80 (320px) so model names & badges never truncate */
        .agy-overlay:has([data-testid="model-selector-panel"]) {
            width: max-content !important;
            min-width: min(370px, calc(100vw - 24px)) !important;
            max-width: min(460px, calc(100vw - 24px)) !important;
        }
        [data-testid="model-selector-panel"] [role="menuitem"] {
            gap: 8px;
            padding-left: 10px;
            padding-right: 10px;
        }

        /* Quiet inline ? help buttons opening exact /guide section */
        .agy-sec-title-wrap {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            min-width: 0;
        }
        .agy-sec-help-btn {
            width: 15px;
            height: 15px;
            padding: 0;
            border-radius: 9999px;
            border: 1px solid var(--border, rgba(148, 163, 184, 0.3));
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            font-family: inherit;
            font-size: 9.5px;
            font-weight: 700;
            line-height: 1;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            opacity: 0.62;
            flex-shrink: 0;
            transition: opacity 0.14s ease, border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
        }
        .agy-sec-help-btn:hover,
        .agy-sec-help-btn:focus-visible {
            opacity: 1;
            border-color: rgba(129, 140, 248, 0.72);
            color: #818cf8;
            background: rgba(99, 102, 241, 0.12);
            outline: none;
        }

        /* Manual 6-step Spotlight UI Tour (never auto-launched) */
        .agy-tour-backdrop {
            position: fixed;
            inset: 0;
            width: 100vw;
            height: 100vh;
            max-width: none;
            max-height: none;
            margin: 0;
            padding: 0;
            border: none;
            background: transparent;
            overflow: hidden;
            z-index: 9998;
            display: none;
            opacity: 0;
            pointer-events: auto;
            -webkit-app-region: no-drag;
            transition: opacity 0.18s ease;
        }
        .agy-tour-backdrop::backdrop,
        .agy-tour-card::backdrop {
            display: none;
            background: transparent;
        }
        .agy-tour-backdrop.open {
            display: block;
            opacity: 1;
        }
        .agy-tour-ring {
            position: fixed;
            top: 0;
            left: 0;
            width: 0;
            height: 0;
            border-radius: 10px;
            background: transparent;
            pointer-events: none;
            box-sizing: border-box;
            border: 2px solid rgba(129, 140, 248, 0.96);
            box-shadow:
                inset 0 0 0 1px rgba(255, 255, 255, 0.16),
                0 0 0 3px rgba(99, 102, 241, 0.28),
                0 0 18px 2px rgba(99, 102, 241, 0.34),
                0 0 0 max(220vw, 220vh) rgba(5, 7, 14, 0.62);
            transition:
                left 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                top 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                height 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                border-radius 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .agy-tour-ring.no-anim { transition: none !important; }

        .agy-tour-card {
            position: fixed;
            inset: auto;
            top: 0;
            left: 0;
            margin: 0;
            padding: 14px 15px 13px;
            width: min(312px, calc(100vw - 24px));
            max-width: calc(100vw - 24px);
            box-sizing: border-box;
            background: var(--card, var(--background, #1c1d22));
            color: var(--foreground, #e8eaed);
            border: 1px solid var(--card-border, var(--border, #34373e));
            border-radius: 13px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(129, 140, 248, 0.24);
            font-family: inherit;
            z-index: 9999;
            display: none;
            flex-direction: column;
            gap: 8px;
            overflow: visible;
            opacity: 0;
            -webkit-app-region: no-drag;
            transition:
                left 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                top 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                opacity 0.16s ease;
        }
        .agy-tour-card.open {
            display: flex;
            opacity: 1;
        }
        .agy-tour-card.no-anim { transition: none !important; }
        .agy-tour-card[data-side="none"] {
            max-height: calc(100vh - 24px);
            overflow-y: auto;
        }
        .agy-tour-arrow {
            position: absolute;
            width: 10px;
            height: 10px;
            background: var(--card, var(--background, #1c1d22));
            border: 1px solid var(--card-border, var(--border, #34373e));
            transform: rotate(45deg);
            pointer-events: none;
            display: none;
        }
        .agy-tour-card[data-side="left"] .agy-tour-arrow {
            display: block;
            right: -6px;
            top: var(--agy-arrow-y, 26px);
            margin-top: -5px;
            border-left: none;
            border-bottom: none;
        }
        .agy-tour-card[data-side="right"] .agy-tour-arrow {
            display: block;
            left: -6px;
            top: var(--agy-arrow-y, 26px);
            margin-top: -5px;
            border-right: none;
            border-top: none;
        }
        .agy-tour-card[data-side="bottom"] .agy-tour-arrow {
            display: block;
            top: -6px;
            left: var(--agy-arrow-x, 50%);
            margin-left: -5px;
            border-right: none;
            border-bottom: none;
        }
        .agy-tour-card[data-side="top"] .agy-tour-arrow {
            display: block;
            bottom: -6px;
            left: var(--agy-arrow-x, 50%);
            margin-left: -5px;
            border-left: none;
            border-top: none;
        }
        .agy-tour-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }
        .agy-tour-step-pill {
            display: inline-flex;
            align-items: center;
            padding: 2px 8px;
            border-radius: 9999px;
            background: rgba(99, 102, 241, 0.16);
            color: #818cf8;
            color: color-mix(in srgb, #6366f1 70%, var(--foreground, #e8eaed));
            font-size: 10.5px;
            font-weight: 700;
            letter-spacing: 0.02em;
            line-height: 1.4;
        }
        .agy-tour-head-right {
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }
        .agy-tour-kbd {
            font-size: 9.5px;
            font-weight: 600;
            line-height: 1;
            padding: 3px 5px;
            border-radius: 5px;
            border: 1px solid var(--border, rgba(128, 128, 128, 0.28));
            color: var(--muted-foreground, #9aa0a6);
            background: var(--secondary, rgba(128, 128, 128, 0.08));
            font-family: inherit;
        }
        .agy-tour-close {
            width: 24px;
            height: 24px;
            border: none;
            border-radius: 6px;
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            line-height: 1;
            transition: background-color 0.14s ease, color 0.14s ease;
        }
        .agy-tour-close:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.16));
            color: var(--foreground, #e8eaed);
        }
        .agy-tour-title {
            margin: 2px 0 0;
            font-size: 13.5px;
            font-weight: 650;
            line-height: 1.3;
            color: var(--foreground, #e8eaed);
        }
        .agy-tour-desc {
            margin: 0;
            font-size: 11.8px;
            line-height: 1.5;
            color: var(--muted-foreground, #a1a1aa);
        }
        .agy-tour-dots {
            display: flex;
            align-items: center;
            gap: 5px;
            padding: 3px 0 1px;
        }
        .agy-tour-dot {
            width: 6px;
            height: 6px;
            padding: 0;
            border: none;
            border-radius: 9999px;
            background: var(--muted-foreground, rgba(148, 163, 184, 0.45));
            opacity: 0.35;
            cursor: pointer;
            transition: width 0.2s ease, opacity 0.2s ease, background-color 0.2s ease;
        }
        .agy-tour-dot:hover { opacity: 0.7; }
        .agy-tour-dot.active {
            width: 18px;
            opacity: 1;
            background: #6366f1;
        }
        .agy-tour-foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding-top: 4px;
            flex-wrap: wrap;
        }
        .agy-tour-foot-right {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            margin-left: auto;
        }
        .agy-tour-btn {
            border-radius: 8px;
            padding: 5.5px 11px;
            font-size: 11.5px;
            font-weight: 600;
            line-height: 1.25;
            cursor: pointer;
            font-family: inherit;
            border: 1px solid transparent;
            transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.1s ease;
        }
        .agy-tour-btn:active { transform: scale(0.97); }
        .agy-tour-btn.ghost {
            background: transparent;
            color: var(--muted-foreground, #9aa0a6);
            padding-left: 6px;
            padding-right: 6px;
        }
        .agy-tour-btn.ghost:hover {
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            color: var(--foreground, #e8eaed);
        }
        .agy-tour-btn.secondary {
            background: var(--secondary, rgba(128, 128, 128, 0.14));
            border-color: var(--border, rgba(128, 128, 128, 0.24));
            color: var(--foreground, #e8eaed);
        }
        .agy-tour-btn.secondary:hover {
            background: var(--muted, rgba(128, 128, 128, 0.24));
        }
        .agy-tour-btn.primary {
            background: #10b981;
            color: #ffffff;
        }
        .agy-tour-btn.primary:hover {
            background: #059669;
        }
        .agy-tour-btn.primary.done {
            background: #10b981;
            color: #ffffff;
        }
        .agy-tour-btn.primary.done:hover {
            background: #059669;
        }
        .agy-tour-btn:focus-visible,
        .agy-tour-close:focus-visible,
        .agy-tour-dot:focus-visible {
            outline: 2px solid #818cf8;
            outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
            .agy-tour-backdrop,
            .agy-tour-ring,
            .agy-tour-card,
            .agy-tour-dot {
                transition: none !important;
            }
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(popupBackdrop);
    document.body.appendChild(langDropdown);
    document.body.appendChild(wrapper);

    const searchTopbarBtn = document.getElementById('agy-search-topbar-btn');
    const chronicleTopbarBtn = document.getElementById('agy-chronicle-topbar-btn');
    const bmTopbarBtn = document.getElementById('agy-bm-topbar-btn');
    if (chronicleTopbarBtn) {
        chronicleTopbarBtn.title = getSavedLanguage().startsWith('ru') ? 'Память проекта · решения, задачи и связи' : 'Project Memory · decisions, tasks & links';
        const openChr = (e) => {
            e.stopPropagation();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openChronicle === 'function') {
                window.__agy_toolkit_api.openChronicle(chronicleTopbarBtn);
            }
        };
        chronicleTopbarBtn.addEventListener('click', openChr);
        chronicleTopbarBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openChr(e); } });
    }
    const ctxMiniBar = document.getElementById('agy-ctx-mini-bar');
    const btnEn = document.getElementById('lang-btn-en');
    const btnAlt = document.getElementById('lang-btn-alt');
    const btnAltLabel = document.getElementById('lang-btn-alt-label');
    const btnLangMenu = document.getElementById('lang-btn-menu');
    const versionBtn = document.getElementById('antigravity-version-btn');
    const popupCard = document.getElementById('update-popup-card');
    const popupClose = document.getElementById('update-popup-close');
    const tabChatBtn = document.getElementById('agy-tab-chat');
    const tabSearchBtn = document.getElementById('agy-tab-search');
    const tabAiBtn = document.getElementById('agy-tab-ai');
    const tabAiDot = document.getElementById('agy-tab-ai-dot');
    const tabModulesBtn = document.getElementById('agy-tab-modules');
    const tabUpdatesBtn = document.getElementById('agy-tab-updates');
    const tabUpdatesDot = document.getElementById('agy-tab-updates-dot');
    const paneChat = document.getElementById('agy-pane-chat');
    const paneSearch = document.getElementById('agy-pane-search');
    const paneAi = document.getElementById('agy-pane-ai');
    const paneModules = document.getElementById('agy-pane-modules');
    const paneUpdates = document.getElementById('agy-pane-updates');
    const popupTitle = document.getElementById('update-popup-title');
    const popupMeta = document.getElementById('update-popup-meta');
    const popupVersionBadge = document.getElementById('update-version-badge');
    const popupDesc = document.getElementById('update-popup-desc');
    const brandSub = document.getElementById('agy-brand-sub');
    const checkInstallBtn = document.getElementById('update-check-install-btn');
    const checkInstallLbl = document.getElementById('update-check-install-lbl');
    const restartBtn = document.getElementById('update-restart-action-btn');
    const restartLbl = document.getElementById('update-restart-lbl');
    const starBtn = document.getElementById('update-star-action-btn');
    const supportBtn = document.getElementById('update-support-action-btn');
    const feedbackBtn = document.getElementById('update-feedback-action-btn');
    const autoUpdateRow = document.getElementById('update-autoupdate-row');
    const autoUpdateSwitch = document.getElementById('update-autoupdate-switch');
    const betaChannelRow = document.getElementById('update-beta-channel-row');
    const betaChannelSwitch = document.getElementById('update-beta-channel-switch');
    const uninstallTriggerBtn = document.getElementById('update-uninstall-trigger-btn');
    const uninstallConfirmBox = document.getElementById('update-uninstall-confirm-box');
    const uninstallWarnText = document.getElementById('update-uninstall-warn-text');
    const uninstallConfirmBtn = document.getElementById('update-uninstall-confirm-btn');
    const uninstallCancelBtn = document.getElementById('update-uninstall-cancel-btn');

    function getActiveTabSubtitle() {
        if (activeTab === 'search') return tk('tabSearch');
        if (activeTab === 'ai') return isUiRu() ? 'Модели' : 'Models';
        if (activeTab === 'modules') return tk('tabModules');
        if (activeTab === 'updates') return tk('tabInfo');
        return tk('tabChat');
    }

    function switchTab(nextTab) {
        const norm = (nextTab === 'search' || nextTab === 'ai' || nextTab === 'modules' || nextTab === 'updates') ? nextTab : 'chat';
        activeTab = norm;
        if (tabChatBtn) tabChatBtn.classList.toggle('active', activeTab === 'chat');
        if (tabSearchBtn) tabSearchBtn.classList.toggle('active', activeTab === 'search');
        if (tabAiBtn) tabAiBtn.classList.toggle('active', activeTab === 'ai');
        if (tabModulesBtn) tabModulesBtn.classList.toggle('active', activeTab === 'modules');
        if (tabUpdatesBtn) tabUpdatesBtn.classList.toggle('active', activeTab === 'updates');
        if (paneChat) paneChat.classList.toggle('active', activeTab === 'chat');
        if (paneSearch) paneSearch.classList.toggle('active', activeTab === 'search');
        if (paneAi) paneAi.classList.toggle('active', activeTab === 'ai');
        if (paneModules) paneModules.classList.toggle('active', activeTab === 'modules');
        if (paneUpdates) paneUpdates.classList.toggle('active', activeTab === 'updates');
        if (brandSub) brandSub.textContent = `v${currentLocalVersion} · ${getActiveTabSubtitle()}`;
        if (activeTab === 'modules') void refreshModulesPane();
        if (activeTab === 'updates') {
            renderAgyDiagnostics();
            if (!diagData && !diagBusy) void loadAgyDiagnostics(true);
        }
    }
    if (tabChatBtn) tabChatBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('chat'); });
    if (tabSearchBtn) tabSearchBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('search'); });
    if (tabAiBtn) tabAiBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('ai'); });
    if (tabModulesBtn) tabModulesBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('modules'); });
    if (tabUpdatesBtn) tabUpdatesBtn.addEventListener('click', (e) => { e.stopPropagation(); switchTab('updates'); });

    function isUiRu() {
        try {
            const code = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en';
            return String(code || 'en').toLowerCase().startsWith('ru');
        } catch (e) {
            return false;
        }
    }

    function setCmMsg(txt, isErr) {
        const m = document.getElementById('tk-cm-msg');
        if (!m) return;
        if (!txt) { m.style.display = 'none'; return; }
        m.style.display = 'block';
        m.style.color = isErr ? '#f87171' : '#34d399';
        m.textContent = txt;
    }

    async function refreshModulesPane() {
        const listEl = document.getElementById('tk-modules-list');
        const statsEl = document.getElementById('tk-cm-stats');
        const pillEl = document.getElementById('tk-cm-mode-pill');
        const appsCard = document.getElementById('tk-cm-apps-card');
        const appsList = document.getElementById('tk-cm-apps-list');
        if (!listEl) return;
        const isRu = isUiRu();
        try {
            const [resp, provResp] = await Promise.all([
                fetch('http://127.0.0.1:39228/api/modules?cb=' + Date.now(), { cache: 'no-store' }),
                fetch('http://127.0.0.1:39228/api/crossmem/providers?cb=' + Date.now(), { cache: 'no-store' }).catch(() => null),
            ]);
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const data = await resp.json();
            const ps = (provResp && provResp.ok) ? await provResp.json().catch(() => null) : null;
            const hasModel = Boolean(ps?.hasAnyConfiguredProvider || (lastByokStatus && lastByokStatus.configured));
            const cm = data.crossmem || {};
            if (pillEl) {
                const cliEnList = Array.isArray(ps?.routing?.cliEnabled) ? ps.routing.cliEnabled : [];
                const cliLabel = (m) => m === 'cli:agy' ? 'AntiGravity CLI'
                    : m === 'cli:codex' ? 'Codex CLI'
                        : m === 'cli:gemini' ? 'Gemini CLI'
                            : m === 'cli:claude' ? 'Claude CLI' : m;
                const provHuman = ps?.activeConnection?.label
                    || (String(cm.providerMode || '').startsWith('cli:') ? cliLabel(cm.providerMode)
                        : cm.providerMode === 'byok-gemini' ? (cliEnList.length ? `Gemini API + CLI(${cliEnList.join('+')})` : 'Gemini API')
                            : cm.providerMode === 'anthropic' ? 'Anthropic API'
                                : cm.providerMode === 'openai-compat' ? 'OpenAI API'
                                    : cm.providerMode === 'off' ? (cliEnList.length ? `CLI (${cliEnList.join('+')})` : (isRu ? 'не задана' : 'none')) : cm.providerMode);
                pillEl.textContent = cm.available
                    ? (isRu ? `Модель: ${provHuman} ↗` : `Model: ${provHuman} ↗`)
                    : (isRu ? 'нет' : 'missing');
                pillEl.style.cursor = 'pointer';
                pillEl.title = isRu
                    ? 'Активное подключение ИИ для «Памяти проекта» и «Умного сжатия». Нажмите, чтобы сменить или добавить другое.'
                    : 'Active AI connection for Project Memory & Smart Compact. Click to switch or add another.';
                if (!pillEl.dataset.wired) {
                    pillEl.dataset.wired = '1';
                    pillEl.addEventListener('click', (ev) => { ev.stopPropagation(); switchTab('ai'); });
                }
            }
            if (statsEl) {
                if (cm.available && cm.stats) {
                    statsEl.textContent = isRu
                        ? `${cm.stats.sessions || 0} чатов в индексе · ${cm.stats.cards || 0} карточек памяти`
                        : `${cm.stats.sessions || 0} indexed chats · ${cm.stats.cards || 0} memory cards`;
                } else {
                    statsEl.textContent = tk('modulesUnavailable');
                }
            }
            const hintApps = document.getElementById('tk-hint-mod-apps');
            if (hintApps) {
                hintApps.textContent = isRu
                    ? 'Подключает общую память через официальный MCP и хуки — без отдельных окон и браузера.'
                    : 'Connects shared memory via official MCP & hooks — no floating windows or browser tabs.';
            }
            const mods = Array.isArray(data.modules) ? data.modules : [];
            listEl.replaceChildren();
            for (const mod of mods) {
                const row = document.createElement('div');
                row.className = 'agy-mod-item';
                const left = document.createElement('div');
                left.style.minWidth = '0';
                const t = document.createElement('div');
                t.className = 'agy-mod-item-title';
                t.append(document.createTextNode((isRu ? mod.name?.ru : mod.name?.en) || mod.id));
                const reqBadge = document.createElement('span');
                if (mod.requiresModel && !hasModel) {
                    reqBadge.className = 'agy-mod-req need';
                    reqBadge.textContent = isRu ? 'Нужна модель →' : 'Add model →';
                    reqBadge.addEventListener('click', (ev) => { ev.stopPropagation(); switchTab('ai'); });
                } else if (mod.requiresModel && hasModel) {
                    reqBadge.className = 'agy-mod-req ok';
                    reqBadge.textContent = isRu ? 'Модель готова' : 'Ready';
                } else {
                    reqBadge.className = 'agy-mod-req';
                    reqBadge.textContent = (isRu ? mod.requirement?.ru : mod.requirement?.en) || (isRu ? 'Встроен' : 'Built-in');
                }
                t.append(reqBadge);
                if (mod.beta) {
                    const bb = document.createElement('span');
                    bb.className = 'agy-mod-req';
                    bb.style.cssText = 'color:#fbbf24;border-color:rgba(251,191,36,0.38);background:rgba(245,158,11,0.11);font-weight:600;letter-spacing:0.04em;';
                    bb.textContent = 'BETA';
                    bb.title = isRu
                        ? 'Модуль активно дорабатывается — включается по желанию'
                        : 'Experimental module under active development — opt-in';
                    t.append(bb);
                }
                const d = document.createElement('div');
                d.className = 'agy-mod-item-desc';
                d.textContent = (isRu ? mod.summary?.ru : mod.summary?.en) || '';
                left.append(t, d);

                const effectiveEnabled = mod.requiresModel
                    ? Boolean(mod.enabled && hasModel)
                    : Boolean(mod.enabled);
                const sw = document.createElement('div');
                sw.className = 'update-toggle-switch' + (effectiveEnabled ? ' active' : '');
                sw.setAttribute('role', 'switch');
                sw.setAttribute('aria-checked', effectiveEnabled ? 'true' : 'false');
                sw.style.flexShrink = '0';
                sw.style.cursor = 'pointer';
                const knob = document.createElement('div');
                knob.className = 'update-toggle-knob';
                sw.appendChild(knob);
                sw.addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    const nextVal = !sw.classList.contains('active');
                    if (mod.requiresModel && nextVal && !hasModel) {
                        setCmMsg(isRu ? 'Сначала добавьте подключение во вкладке «Модели».' : 'Connect an AI model in the Models tab first.', true);
                        switchTab('ai');
                        return;
                    }
                    sw.classList.toggle('active', nextVal);
                    sw.setAttribute('aria-checked', nextVal ? 'true' : 'false');
                    try {
                        if (mod.id === 'project-memory') {
                            const pmr = await fetch('http://127.0.0.1:39228/api/crossmem/project-memory/toggle', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ enabled: nextVal })
                            });
                            const pmj = await pmr.json().catch(() => ({}));
                            if (!pmr.ok || !pmj.ok) {
                                sw.classList.toggle('active', !nextVal);
                                sw.setAttribute('aria-checked', (!nextVal) ? 'true' : 'false');
                                setCmMsg(pmj.error || 'Error', true);
                                if (pmj.needsModel) switchTab('ai');
                                return;
                            }
                            setCmMsg(nextVal
                                ? (isRu ? '✓ Память проекта включена (запись + подача агенту). Откройте иконку в шапке, чтобы собрать историю.' : '✓ Project Memory enabled (record + auto-context). Open topbar icon to sync history.')
                                : (isRu ? 'Память проекта полностью выключена (запись и хук остановлены).' : 'Project Memory disabled (recording & hook stopped).'), false);
                        }
                        await fetch('http://127.0.0.1:39228/api/modules/toggle', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: mod.id, enabled: nextVal })
                        });
                        if (mod.settingKey && window.__agy_toolkit_api && typeof window.__agy_toolkit_api.saveSettings === 'function') {
                            window.__agy_toolkit_api.saveSettings({ [mod.settingKey]: nextVal });
                            renderToolkitControls();
                        }
                        if (typeof window.__agy_sync_pm_visibility === 'function') {
                            window.__agy_sync_pm_visibility(mod.id === 'project-memory' ? nextVal : undefined);
                        }
                    } catch (e) {}
                });
                row.append(left, sw);
                listEl.appendChild(row);
            }

            if (appsCard && appsList && cm.desktopApps) {
                appsCard.style.display = 'block';
                const secAppsEl = document.getElementById('tk-sec-mod-apps');
                const hintAppsEl = document.getElementById('tk-hint-mod-apps');
                const starLblEl = document.getElementById('tk-cm-star-lbl');
                const starBtnEl = document.getElementById('tk-cm-star-btn');
                const cxInfo = cm.codexDesktop || {};
                const cmRepoUrl = cxInfo.repoUrl || 'https://github.com/WiseYaroslav28/crossmem';
                if (secAppsEl) secAppsEl.textContent = cmIdeText('secTitle');
                if (hintAppsEl) hintAppsEl.textContent = cmIdeText('secHint');
                if (starLblEl) starLblEl.textContent = cmIdeText('starShort');
                if (starBtnEl && !starBtnEl.dataset.bound) {
                    starBtnEl.dataset.bound = '1';
                    starBtnEl.addEventListener('click', (ev) => {
                        ev.stopPropagation();
                        openExternalUrl(cmRepoUrl);
                    });
                }

                appsList.replaceChildren();
                const targets = [
                    ['codex', 'Codex Desktop / CLI', cm.desktopApps.codex],
                    ['claude', 'Claude Desktop / Code', cm.desktopApps.claude],
                    ['antigravity', 'AntiGravity MCP', cm.desktopApps.antigravity],
                ];
                for (const [key, label, info] of targets) {
                    const row = document.createElement('div');
                    row.className = 'agy-mod-item';
                    const left = document.createElement('div');
                    left.style.cssText = 'min-width:0;flex:1 1 auto;';
                    const found = Boolean(info?.detected || info?.desktopDetected || info?.historyAvailable || (key === 'codex' && cxInfo.found));
                    const cfgd = Boolean(info?.mcpConfigured);
                    const lt = document.createElement('div');
                    lt.className = 'agy-mod-item-title';
                    lt.textContent = label;
                    const ld = document.createElement('div');
                    ld.className = 'agy-mod-item-desc';
                    if (key === 'codex') {
                        if (cfgd) {
                            ld.textContent = cxInfo.shortcutExists
                                ? cmIdeText('codexConnectedSc')
                                : (cxInfo.found && cxInfo.platform === 'win32' ? cmIdeText('codexConnectedNoSc') : cmIdeText('codexConnectedSc').split('·')[0].trim());
                        } else {
                            ld.textContent = found ? cmIdeText('codexDetected') : cmIdeText('notFound');
                        }
                    } else if (key === 'claude') {
                        ld.textContent = cfgd ? cmIdeText('claudeConnected') : (found ? cmIdeText('claudeDetected') : cmIdeText('notFound'));
                    } else {
                        ld.textContent = cfgd ? cmIdeText('agyConnected') : (found ? cmIdeText('detectedSimple') : cmIdeText('notFound'));
                    }
                    left.append(lt, ld);

                    const actions = document.createElement('div');
                    actions.className = 'agy-mod-app-actions';

                    const btn = document.createElement('button');
                    btn.type = 'button';
                    // Единый акцентный стиль для всех кнопок «Установить» (независимо от детекта на ПК)
                    btn.className = 'agy-mod-app-btn' + (!cfgd && (key === 'codex' || key === 'claude') ? ' primary' : '');
                    btn.textContent = cfgd ? cmIdeText('resync') : ((key === 'codex' || key === 'claude') ? cmIdeText('install') : cmIdeText('connect'));
                    btn.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        btn.disabled = true;
                        try {
                            const sr = await fetch('http://127.0.0.1:39228/api/crossmem/setup-app', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ target: key, withShortcut: true })
                            });
                            const sj = await sr.json();
                            if (sj.ok) {
                                if (key === 'codex' || key === 'claude') cmGuideExpanded = true;
                                const msg = key === 'codex'
                                    ? (sj.shortcut?.ok || sj.codexDesktop?.shortcutExists ? cmIdeText('doneCodexSc') : cmIdeText('doneCodex'))
                                    : (key === 'claude' ? cmIdeText('doneClaude') : `${label}: ✓`);
                                setCmMsg(msg, false);
                            } else {
                                setCmMsg(sj.error || 'Error', true);
                            }
                            void refreshModulesPane();
                        } catch (e) { setCmMsg(e.message, true); }
                        finally { btn.disabled = false; }
                    });
                    actions.appendChild(btn);

                    if (key === 'codex' && cxInfo.found && cxInfo.platform === 'win32') {
                        const scBtn = document.createElement('button');
                        scBtn.type = 'button';
                        scBtn.className = 'agy-mod-app-btn' + (!cxInfo.shortcutExists && cfgd ? ' primary' : '');
                        scBtn.textContent = cxInfo.shortcutExists ? cmIdeText('launchBtn') : cmIdeText('shortcutBtn');
                        scBtn.title = cxInfo.shortcutExists ? 'Codex (CrossMem)' : cmIdeText('doneShortcut');
                        scBtn.addEventListener('click', async (ev) => {
                            ev.stopPropagation();
                            scBtn.disabled = true;
                            try {
                                const sr = await fetch('http://127.0.0.1:39228/api/crossmem/codex-shortcut', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ launch: Boolean(cxInfo.shortcutExists) })
                                });
                                const sj = await sr.json();
                                cmGuideExpanded = true;
                                setCmMsg(sj.ok ? cmIdeText('doneShortcut') : (sj.error || 'Error'), !sj.ok);
                                void refreshModulesPane();
                            } catch (e) { setCmMsg(e.message, true); }
                            finally { scBtn.disabled = false; }
                        });
                        actions.appendChild(scBtn);
                    }

                    if (key === 'codex' && cxInfo.codexPpInstalled && !cxInfo.codexPpExtInstalled) {
                        const ppBtn = document.createElement('button');
                        ppBtn.type = 'button';
                        ppBtn.className = 'agy-mod-app-btn';
                        ppBtn.textContent = cmIdeText('codexPpBtn');
                        ppBtn.addEventListener('click', async (ev) => {
                            ev.stopPropagation();
                            ppBtn.disabled = true;
                            try {
                                const sr = await fetch('http://127.0.0.1:39228/api/crossmem/setup-app', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ target: 'codexpp' })
                                });
                                const sj = await sr.json();
                                setCmMsg(sj.ok ? cmIdeText('doneCodexPp') : (sj.error || 'Error'), !sj.ok);
                                void refreshModulesPane();
                            } catch (e) { setCmMsg(e.message, true); }
                            finally { ppBtn.disabled = false; }
                        });
                        actions.appendChild(ppBtn);
                    }

                    if (actions.children.length > 1) row.classList.add('stacked');
                    row.append(left, actions);
                    appsList.appendChild(row);
                }

                // Collapsible quick-start guide for Codex & Claude (auto-opens after 1-click install!)
                const guideToggle = document.createElement('button');
                guideToggle.type = 'button';
                guideToggle.className = 'agy-cm-guide-toggle';
                const guideBody = document.createElement('div');
                guideBody.className = 'agy-cm-guide-body';
                guideBody.style.display = cmGuideExpanded ? 'flex' : 'none';

                const syncGuideToggle = () => {
                    guideToggle.textContent = '';
                    const lbl = document.createElement('span');
                    lbl.textContent = `📖 ${cmIdeText('guideToggle')}`;
                    const arr = document.createElement('span');
                    arr.textContent = cmGuideExpanded ? '▴' : '▾';
                    guideToggle.append(lbl, arr);
                    guideBody.style.display = cmGuideExpanded ? 'flex' : 'none';
                };
                syncGuideToggle();
                guideToggle.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    cmGuideExpanded = !cmGuideExpanded;
                    syncGuideToggle();
                });

                const pCodex = document.createElement('div');
                pCodex.textContent = `• ${cxInfo.platform === 'win32' ? cmIdeText('guideCodexWin') : cmIdeText('guideCodexMac')}`;
                const pClaude = document.createElement('div');
                pClaude.textContent = `• ${cmIdeText('guideClaude')}`;
                const cmdText = cxInfo.platform === 'win32'
                    ? (cxInfo.installCmd || 'irm https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/install.ps1 | iex')
                    : (cxInfo.found && cxInfo.launchCmd ? cxInfo.launchCmd : (cxInfo.installCmd || 'curl -fsSL https://raw.githubusercontent.com/WiseYaroslav28/crossmem/main/install.sh | bash'));
                const codeBox = document.createElement('div');
                codeBox.className = 'agy-cm-guide-code';
                codeBox.textContent = cmdText;

                const foot = document.createElement('div');
                foot.className = 'agy-cm-guide-foot';
                const copyBtn = document.createElement('button');
                copyBtn.type = 'button';
                copyBtn.className = 'agy-mod-app-btn';
                copyBtn.textContent = `📋 ${cmIdeText('copyCmd')}`;
                copyBtn.addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    try {
                        await navigator.clipboard.writeText(cmdText);
                        copyBtn.textContent = cmIdeText('copied');
                        setTimeout(() => { copyBtn.textContent = `📋 ${cmIdeText('copyCmd')}`; }, 1800);
                    } catch {}
                });
                const starGuideBtn = document.createElement('button');
                starGuideBtn.type = 'button';
                starGuideBtn.className = 'agy-cm-star-pill';
                starGuideBtn.innerHTML = `<span style="color:#fbbf24;display:inline-flex;">${AGY_TOP_ICONS.star}</span><span>${cmIdeText('starCta')}</span><span style="opacity:0.7;">↗</span>`;
                starGuideBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    openExternalUrl(cmRepoUrl);
                });
                foot.append(copyBtn, starGuideBtn);
                guideBody.append(pCodex, pClaude, codeBox, foot);
                appsList.append(guideToggle, guideBody);
            }
        } catch (err) {
            if (statsEl) statsEl.textContent = tk('modulesUnavailable');
        }
    }

    const btnCmCompact = document.getElementById('tk-btn-cm-compact');
    const btnCmChronicle = document.getElementById('tk-btn-cm-chronicle');
    const btnCmSearch = document.getElementById('tk-btn-cm-search');
    if (btnCmChronicle) {
        const lblChr = document.getElementById('tk-lbl-cm-chronicle');
        if (lblChr) lblChr.textContent = getSavedLanguage().startsWith('ru') ? 'Память проекта' : 'Project Memory';
        btnCmChronicle.addEventListener('click', (e) => {
            e.stopPropagation();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openChronicle === 'function') {
                window.__agy_toolkit_api.openChronicle(chronicleTopbarBtn || ctxMiniBar || versionBtn);
            }
        });
    }
    if (btnCmCompact) {
        btnCmCompact.addEventListener('click', (e) => {
            e.stopPropagation();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openSmartCompact === 'function') {
                window.__agy_toolkit_api.openSmartCompact(ctxMiniBar || versionBtn);
            }
        });
    }
    if (btnCmSearch) {
        btnCmSearch.addEventListener('click', (e) => {
            e.stopPropagation();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openChatSearch === 'function') {
                window.__agy_toolkit_api.openChatSearch();
            }
        });
    }

    let lastVectorStatus = null;
    let vectorStatusUnavailable = false;
    let vectorPollTimer = null;
    let lastByokStatus = null;
    let byokUnavailable = false;
    let byokShowAddForm = false;

    function escByokHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function formatCompactRpd(n) {
        const num = Number(n || 0);
        if (num >= 1000) return (num / 1000).toFixed(num % 1000 === 0 ? 0 : 1) + 'k';
        return String(num);
    }

    function setByokMsg(text, kind) {
        const el = document.getElementById('tk-byok-msg');
        if (!el) return;
        if (!text) {
            el.style.display = 'none';
            el.textContent = '';
            el.className = 'agy-byok-msg';
            return;
        }
        el.style.display = '';
        el.textContent = text;
        el.className = 'agy-byok-msg' + (kind ? ' ' + kind : '');
    }

    function renderByokPanel() {
        const api = window.__agy_toolkit_api;
        if (!api) return;
        const cfg = api.getSettings();
        const st = lastByokStatus;
        const restartBox = document.getElementById('tk-byok-restart-box');
        const mainCard = document.getElementById('tk-byok-main-card');
        const introEl = document.getElementById('tk-byok-intro');
        const pill = document.getElementById('tk-byok-pill');
        const qWrap = document.getElementById('tk-byok-quota-wrap');
        const dotEl = document.getElementById('tk-byok-dot');
        const qTxt = document.getElementById('tk-byok-quota-txt');
        const barFill = document.getElementById('tk-byok-bar-fill');
        const listEl = document.getElementById('tk-byok-keys-list');
        const addMoreBtn = document.getElementById('tk-byok-add-more-btn');
        const addForm = document.getElementById('tk-byok-add-form');
        const poolCfg = document.getElementById('tk-byok-pool-cfg');
        const rotBlock = document.getElementById('tk-byok-rot-block');
        const valCapEl = document.getElementById('tk-val-byok-cap');
        const hintCapEl = document.getElementById('tk-hint-byok-cap');
        const hintRotEl = document.getElementById('tk-hint-byok-rot');
        const swRerank = document.getElementById('tk-sw-rerank');
        const swSearchRerank = document.getElementById('tk-sw-search-rerank');
        const btnGotoAi = document.getElementById('tk-btn-goto-ai');
        const hintSearchRerank = document.getElementById('tk-hint-search-rerank');

        const configured = !byokUnavailable && !!(st && st.configured);
        const keys = (!byokUnavailable && st && Array.isArray(st.keys)) ? st.keys : [];
        if (tabAiDot) tabAiDot.classList.toggle('show', configured);

        // Bridge row inside Search tab (Layer 4 Rerank — supports Gemini Decision, offline Ollama, or API LLM)
        const rerankPanel = document.getElementById('tk-rerank-panel');
        if (btnGotoAi && swSearchRerank && hintSearchRerank) {
            const rrOn = cfg.decisionRerankEnabled === true;
            const rrEng = ['decision', 'ollama', 'llm'].includes(cfg.rerankEngine) ? cfg.rerankEngine : 'decision';
            swSearchRerank.style.display = '';
            swSearchRerank.classList.toggle('active', rrOn);
            swSearchRerank.setAttribute('aria-checked', String(rrOn));
            const needKeySetup = rrOn && rrEng === 'decision' && !configured;
            btnGotoAi.style.display = needKeySetup ? '' : 'none';
            hintSearchRerank.textContent = needKeySetup ? tk('searchRerankNeedKey') : tk('searchRerankSubMulti');
            if (rerankPanel) rerankPanel.style.display = rrOn ? 'flex' : 'none';
            document.querySelectorAll('#tk-seg-rerank-engine .agy-seg-btn').forEach((b) => {
                b.classList.toggle('active', b.getAttribute('data-engine') === rrEng);
            });
        }

        // Show Google Gemini stats card below Connected Models ONLY when a Gemini key is configured!
        if (restartBox && mainCard) {
            if (byokUnavailable) {
                restartBox.style.display = 'flex';
                mainCard.style.display = 'none';
                const addCardEl = document.getElementById('tk-add-conn-card');
                const extCardEl = document.getElementById('tk-ext-prov-card');
                if (addCardEl) addCardEl.style.display = 'none';
                if (extCardEl) extCardEl.style.display = 'none';
                if (poolCfg) poolCfg.style.display = 'none';
                return;
            }
            restartBox.style.display = 'none';
            const addCardEl = document.getElementById('tk-add-conn-card');
            if (addCardEl) addCardEl.style.display = 'flex';
            mainCard.style.display = configured ? 'flex' : 'none';
        }

        const isRuUi = String(typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en').startsWith('ru');
        const cmUsage = (st && st.crossmemUsage && st.crossmemUsage.ok) ? st.crossmemUsage : null;
        const decUsedLocal = Number(st?.totalRpdUsed || 0);
        const decCapLocal = Math.max(1, Number(st?.totalRpdCapacity || 9500));
        const toFiniteNonNeg = (v, fb = 0) => {
            const n = Number(v);
            return Number.isFinite(n) && n >= 0 ? n : fb;
        };
        const enabledKeyCnt = Math.max(
            1,
            toFiniteNonNeg(st?.enabledKeysCount, 0)
            || keys.filter((k) => k && k.state !== 'disabled' && !k.disabled).length
            || 1
        );
        const decRpmLocal = toFiniteNonNeg(st?.totalRpmUsed, toFiniteNonNeg(st?.rpmUsed, 0));
        const decTpmLocal = toFiniteNonNeg(st?.totalTpmUsed, 0);
        const decRpmPerKey = toFiniteNonNeg(st?.rpmLimit, 200) || 200;
        const decTpmPerKey = toFiniteNonNeg(st?.tpmLimit, 50000) || 50000;
        const mergedModels = [];
        if (cmUsage && Array.isArray(cmUsage.models)) {
            const roleMap = isRuUi
                ? {
                    'gemma-4-31b-it': 'Память · фон',
                    'gemma-4-26b-a4b-it': 'фон · резерв',
                    'gemini-3.5-flash-lite': 'сжатие · vision',
                    'gemini-3.1-flash-lite': 'сжатие · vision',
                    'gemini-decision-1': 'rerank · MCP',
                    'gemini-2.5-flash-lite': 'резерв',
                }
                : {
                    'gemma-4-31b-it': 'Chronicle · bg',
                    'gemma-4-26b-a4b-it': 'bg · fallback',
                    'gemini-3.5-flash-lite': 'compact · vision',
                    'gemini-3.1-flash-lite': 'compact · vision',
                    'gemini-decision-1': 'rerank · MCP',
                    'gemini-2.5-flash-lite': 'fallback',
                };
            for (const m of cmUsage.models) {
                if (!m || typeof m !== 'object') continue;
                const isDec = m.id === 'gemini-decision-1';
                const used = isDec ? (toFiniteNonNeg(m.usedToday, 0) + toFiniteNonNeg(decUsedLocal, 0)) : toFiniteNonNeg(m.usedToday, 0);
                const lim = isDec ? toFiniteNonNeg(decCapLocal, 9500) : toFiniteNonNeg(m.rpdLimit, 0);
                const rpmLim = toFiniteNonNeg(m.rpmLimit, toFiniteNonNeg(m.rpm, 0) * enabledKeyCnt);
                const rpmUsed = toFiniteNonNeg(m.rpmUsed, 0) + (isDec ? decRpmLocal : 0);
                const tpmLim = toFiniteNonNeg(m.tpmLimit, toFiniteNonNeg(m.tpm, 0) * enabledKeyCnt);
                const tpmUsed = toFiniteNonNeg(m.tpmUsed, 0) + (isDec ? decTpmLocal : 0);
                mergedModels.push({
                    id: m.id,
                    label: m.label || m.id,
                    role: roleMap[m.id] || (m.category === 'custom' ? (isRuUi ? 'своя модель' : 'custom') : ''),
                    used,
                    limit: lim,
                    rpmUsed,
                    rpmLimit: rpmLim,
                    tpmUsed,
                    tpmLimit: tpmLim,
                    cooldownSec: Math.round(toFiniteNonNeg(m.cooldownSec, 0)),
                    exhausted: Boolean(m.exhausted) || (lim > 0 && used >= lim),
                    note: isDec ? (isRuUi ? `мягкий лимит (из ${formatCompactRpd(toFiniteNonNeg(m.rpdLimit, 10000))} free RPD)` : `soft cap of ${formatCompactRpd(toFiniteNonNeg(m.rpdLimit, 10000))} free RPD`) : '',
                });
            }
        } else if (configured) {
            const safeDecUsed = toFiniteNonNeg(decUsedLocal, 0);
            const safeDecCap = Math.max(1, toFiniteNonNeg(decCapLocal, 9500));
            mergedModels.push({
                id: 'gemini-decision-1',
                label: 'Gemini Decision 1',
                role: 'rerank · MCP',
                used: safeDecUsed,
                limit: safeDecCap,
                rpmUsed: decRpmLocal,
                rpmLimit: decRpmPerKey * enabledKeyCnt,
                tpmUsed: decTpmLocal,
                tpmLimit: decTpmPerKey * enabledKeyCnt,
                cooldownSec: 0,
                exhausted: safeDecUsed >= safeDecCap,
                note: isRuUi ? 'мягкий лимит (из 10k free RPD)' : 'soft cap of 10k free RPD',
            });
        }
        const totalAllUsed = mergedModels.reduce((s, m) => s + Number(m.used || 0), 0);
        const totalAllCap = mergedModels.reduce((s, m) => s + Number(m.limit || 0), 0);
        const cmKeyByMask = new Map();
        const cmKeyByLabel = new Map();
        if (cmUsage && Array.isArray(cmUsage.keys)) {
            for (const ck of cmUsage.keys) {
                if (ck.masked) cmKeyByMask.set(String(ck.masked), Number(ck.usedToday || 0));
                if (ck.label) cmKeyByLabel.set(String(ck.label), Number(ck.usedToday || 0));
            }
        }

        if (pill) {
            if (configured) {
                pill.textContent = isRuUi
                    ? `${formatCompactRpd(totalAllUsed)} / день`
                    : `${formatCompactRpd(totalAllUsed)} today`;
                pill.title = isRuUi
                    ? `Всего запросов сегодня по всем моделям Gemini API: ${totalAllUsed.toLocaleString()} (суммарный пул ~${formatCompactRpd(totalAllCap)} RPD)`
                    : `Total requests today across all Gemini API models: ${totalAllUsed.toLocaleString()} (~${formatCompactRpd(totalAllCap)} RPD combined pool)`;
            } else {
                pill.textContent = isRuUi ? 'Бесплатный ключ' : 'Free tier';
            }
        }
        if (introEl) introEl.style.display = byokShowAddForm ? 'flex' : 'none';
        if (addMoreBtn) addMoreBtn.style.display = 'none';
        if (addForm) {
            addForm.style.display = byokShowAddForm ? 'flex' : 'none';
        }

        if (qWrap && qTxt && barFill && dotEl) {
            if (configured) {
                qWrap.style.display = 'flex';
                const maxRatio = mergedModels.reduce((mx, m) => (m.limit > 0 ? Math.max(mx, m.used / m.limit) : mx), 0);
                const pct = Math.min(100, Math.round(maxRatio * 100));
                barFill.style.width = (totalAllUsed > 0 ? Math.max(3, pct) : 0) + '%';
                dotEl.className = 'agy-vec-dot ' + (st.healthyKeysCount > 0 ? 'ready' : 'err');
                const resetTxt = cmUsage?.resetInLabel || st.resetInLabel || '—';
                qTxt.textContent = isRuUi
                    ? `Всего: ${totalAllUsed.toLocaleString()} req · сброс через ${resetTxt}`
                    : `Total: ${totalAllUsed.toLocaleString()} req · resets in ${resetTxt}`;
            } else {
                qWrap.style.display = 'none';
            }
        }
        if (listEl) {
            listEl.innerHTML = '';
            listEl.style.display = keys.length ? 'flex' : 'none';
            keys.forEach((k) => {
                const row = document.createElement('div');
                row.className = 'agy-byok-key-row';
                const dotCls = k.state === 'ready' ? 'ready' : (k.state === 'cooldown' ? 'busy' : 'err');
                const cmExtra = cmKeyByMask.has(String(k.masked))
                    ? cmKeyByMask.get(String(k.masked))
                    : (cmKeyByLabel.has(String(k.label)) ? cmKeyByLabel.get(String(k.label)) : 0);
                const keySum = Number(k.rpdUsed || 0) + Number(cmExtra || 0);
                row.innerHTML = `
                    <span class="agy-byok-key-left">
                        <span class="agy-vec-dot ${dotCls}" title="${escByokHtml(k.state)}"></span>
                        <span class="agy-byok-key-name" title="${escByokHtml(k.label)}">${escByokHtml(k.label)}</span>
                        <span class="agy-byok-key-mask">${escByokHtml(k.masked)}</span>
                    </span>
                    <span class="agy-byok-key-right">
                        <span title="${escByokHtml(isRuUi ? 'Запросов сегодня по всем моделям этого ключа' : 'Total requests today across all models on this key')}">${formatCompactRpd(keySum)} req</span>
                        <button type="button" class="agy-byok-del-btn" data-key-id="${escByokHtml(k.id)}" title="${escByokHtml(tk('byokRemoveKey'))}">✕</button>
                    </span>`;
                const delBtn = row.querySelector('.agy-byok-del-btn');
                if (delBtn) {
                    delBtn.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        delBtn.disabled = true;
                        try {
                            const r = await fetch('http://127.0.0.1:39228/byok-keys', {
                                method: 'POST',
                                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                                body: JSON.stringify({ action: 'remove', id: k.id })
                            });
                            if (r.ok) {
                                const j = await r.json();
                                if (j && j.status) {
                                    lastByokStatus = {
                                        ...j.status,
                                        crossmemUsage: lastByokStatus?.crossmemUsage,
                                        providerSettings: lastByokStatus?.providerSettings,
                                    };
                                }
                                if (!lastByokStatus || !lastByokStatus.configured) {
                                    byokShowAddForm = false;
                                    api.saveSettings({ decisionRerankEnabled: false });
                                }
                                renderToolkitControls();
                                void fetchByokStatus();
                            }
                        } catch (err) {}
                    });
                }
                listEl.appendChild(row);
            });
        }
        // Per-model Gemini API daily (RPD) + per-minute (RPM) usage breakdown
        const modelsWrap = document.getElementById('tk-byok-models-wrap');
        if (modelsWrap) {
            modelsWrap.replaceChildren();
            if (configured && mergedModels.length) {
                modelsWrap.style.display = 'flex';
                const hdr = document.createElement('div');
                hdr.className = 'agy-byok-models-hdr agy-byok-m-grid';
                const hlWrap = document.createElement('div');
                hlWrap.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:4px;min-width:0;';
                const hl = document.createElement('span');
                hl.textContent = isRuUi ? 'Модели ключа' : 'Models on key';
                const hDay = document.createElement('span');
                hDay.textContent = isRuUi ? 'Сутки (RPD)' : 'Day (RPD)';
                hDay.title = isRuUi ? 'Сброс в полночь по тихоокеанскому времени (PT)' : 'Resets at Pacific Time midnight';
                hlWrap.append(hl, hDay);
                const hMin = document.createElement('span');
                hMin.className = 'agy-byok-m-col-rpm';
                hMin.style.cssText = 'text-align:end;white-space:nowrap;';
                hMin.textContent = isRuUi ? 'Мин (RPM)' : 'Min (RPM)';
                hMin.title = isRuUi
                    ? 'Скользящее окно 60 сек. При достижении RPM/TPM запрос автоматически уходит на следующую модель до ошибки 429.'
                    : 'Sliding 60s window. Automatically routes to the next model before hitting HTTP 429.';
                hdr.append(hlWrap, hMin);
                modelsWrap.append(hdr);

                // Used models float smoothly to top, preserving catalog order otherwise
                const ordered = [...mergedModels].sort((a, b) => {
                    if ((b.used > 0) !== (a.used > 0)) return b.used > 0 ? 1 : -1;
                    return 0;
                });
                for (const m of ordered) {
                    const mr = document.createElement('div');
                    mr.className = 'agy-byok-m-row agy-byok-m-grid';
                    const tipParts = [m.label];
                    if (m.limit > 0) tipParts.push(isRuUi ? `Сутки: ${m.used}/${m.limit} RPD` : `Daily: ${m.used}/${m.limit} RPD`);
                    if (m.rpmLimit > 0) tipParts.push(isRuUi ? `60 сек: ${m.rpmUsed}/${m.rpmLimit} RPM` : `60s: ${m.rpmUsed}/${m.rpmLimit} RPM`);
                    if (m.tpmLimit > 0) tipParts.push(`TPM: ${formatCompactRpd(m.tpmUsed)}/${formatCompactRpd(m.tpmLimit)}`);
                    if (m.cooldownSec > 0) tipParts.push(isRuUi ? `Охлаждение: ${m.cooldownSec}с` : `Cooldown: ${m.cooldownSec}s`);
                    if (m.note) tipParts.push(m.note);
                    mr.title = tipParts.join(' · ');

                    // Column 1: Model name + Daily RPD bar
                    const colDay = document.createElement('div');
                    colDay.className = 'agy-byok-m-col';
                    const mt = document.createElement('div');
                    mt.className = 'agy-byok-m-top';
                    const mn = document.createElement('span');
                    mn.className = 'agy-byok-m-name';
                    mn.append(document.createTextNode(m.label));
                    if (m.role) {
                        const rl = document.createElement('span');
                        rl.className = 'agy-byok-m-role';
                        rl.textContent = '· ' + m.role;
                        mn.append(rl);
                    }
                    const ratio = m.limit > 0 ? (m.used / m.limit) : 0;
                    const cls = m.exhausted ? 'full' : (ratio >= 0.75 ? 'warn' : (m.used > 0 ? 'active' : ''));
                    const mv = document.createElement('span');
                    mv.className = 'agy-byok-m-val' + (cls ? ' ' + cls : '');
                    mv.textContent = m.limit > 0
                        ? `${formatCompactRpd(m.used)}/${formatCompactRpd(m.limit)}`
                        : `${formatCompactRpd(m.used)}`;
                    mt.append(mn, mv);
                    colDay.append(mt);
                    if (Number.isFinite(m.limit) && m.limit > 0) {
                        const safeDayVal = Number.isFinite(m.used) ? Math.min(m.limit, Math.max(0, m.used)) : 0;
                        const prog = document.createElement('progress');
                        prog.className = 'agy-byok-m-prog' + (cls === 'warn' || cls === 'full' ? ' ' + cls : '') + (safeDayVal > 0 ? ' has-val' : '');
                        prog.max = m.limit;
                        prog.value = safeDayVal;
                        prog.setAttribute('aria-label', `${m.label} RPD ${safeDayVal}/${m.limit}`);
                        colDay.append(prog);
                    }

                    // Column 2: Compact per-minute RPM mini-bar (60s sliding window)
                    const colMin = document.createElement('div');
                    colMin.className = 'agy-byok-m-col agy-byok-m-col-rpm';
                    const rpmTop = document.createElement('div');
                    rpmTop.className = 'agy-byok-m-top';
                    rpmTop.style.justifyContent = 'flex-end';
                    const rpmRatio = m.rpmLimit > 0 ? (m.rpmUsed / m.rpmLimit) : 0;
                    const rpmCls = m.cooldownSec > 0
                        ? 'warn'
                        : (m.rpmLimit > 0 && m.rpmUsed >= m.rpmLimit
                            ? 'full'
                            : (rpmRatio >= 0.75 ? 'warn' : (m.rpmUsed > 0 ? 'rpm-active' : '')));
                    const rv = document.createElement('span');
                    rv.className = 'agy-byok-m-val' + (rpmCls ? ' ' + rpmCls : '');
                    rv.textContent = m.cooldownSec > 0
                        ? `⏳${m.cooldownSec}s`
                        : (m.rpmLimit > 0 ? `${m.rpmUsed}/${m.rpmLimit}` : '—');
                    rpmTop.append(rv);
                    colMin.append(rpmTop);
                    if (Number.isFinite(m.rpmLimit) && m.rpmLimit > 0) {
                        const safeRpmVal = m.cooldownSec > 0
                            ? m.rpmLimit
                            : (Number.isFinite(m.rpmUsed) ? Math.min(m.rpmLimit, Math.max(0, m.rpmUsed)) : 0);
                        const rProg = document.createElement('progress');
                        rProg.className = 'agy-byok-m-prog rpm' + (rpmCls === 'warn' || rpmCls === 'full' ? ' ' + rpmCls : '') + (safeRpmVal > 0 ? ' has-val' : '');
                        rProg.max = m.rpmLimit;
                        rProg.value = safeRpmVal;
                        rProg.setAttribute('aria-label', m.cooldownSec > 0
                            ? `${m.label} RPM cooldown ${m.cooldownSec}s`
                            : `${m.label} RPM ${safeRpmVal}/${m.rpmLimit}`);
                        colMin.append(rProg);
                    }

                    mr.append(colDay, colMin);
                    modelsWrap.append(mr);
                }
            } else {
                modelsWrap.style.display = 'none';
            }
        }

        const multiProjTipTxt = isRuUi
            ? '💡 Чтобы суммировать бесплатные лимиты, создавайте отдельные проекты в Google AI Studio (1 ключ = 1 проект). Несколько ключей внутри одного проекта делят общий лимит. При подходе к RPM/TPM каскад сам переходит на следующую модель до ошибки 429.'
            : '💡 To stack free-tier quotas, create separate projects in Google AI Studio (1 key per project). Multiple keys in the same project share one quota pool. Approaching RPM/TPM automatically routes to the next model before HTTP 429.';
        const mainTipEl = document.getElementById('tk-byok-multiproj-tip');
        if (mainTipEl) {
            mainTipEl.textContent = multiProjTipTxt;
            mainTipEl.style.display = configured ? 'block' : 'none';
        }
        const introTipEl = document.getElementById('tk-byok-intro-tip');
        if (introTipEl) {
            introTipEl.textContent = multiProjTipTxt;
        }

        // Recent LLM request log (transparent 200 / 503 / 408 latency diagnostics right inside Models!)
        const logsDet = document.getElementById('tk-byok-logs-details');
        const logsSum = document.getElementById('tk-byok-logs-summary');
        const logsList = document.getElementById('tk-byok-logs-list');
        if (logsDet && logsList) {
            const rc = Array.isArray(cmUsage?.recentCalls) ? cmUsage.recentCalls.slice(0, 12) : [];
            if (configured && rc.length) {
                logsDet.style.display = 'block';
                if (logsSum) logsSum.textContent = isRuUi ? `Последние запросы (${rc.length}) ▾` : `Recent requests (${rc.length}) ▾`;
                logsList.replaceChildren();
                for (const c of rc) {
                    if (!c || typeof c !== 'object') continue;
                    const lr = document.createElement('div');
                    lr.style.cssText = 'display:flex;justify-content:space-between;gap:6px;align-items:center;padding:2px 0;border-bottom:1px solid rgba(160,174,192,0.08);';
                    const tsNum = Number(c.ts);
                    const dt = (Number.isFinite(tsNum) && tsNum > 0) ? new Date(tsNum) : null;
                    const hhmm = dt ? `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}:${String(dt.getSeconds()).padStart(2, '0')}` : '--:--:--';
                    const lf = document.createElement('span');
                    lf.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                    lf.textContent = `${hhmm} ${String(c.model || '').replace(/-it$/, '')} · ${c.task || ''}`;
                    if (c.error) lr.title = String(c.error);
                    const statusNum = Number(c.status);
                    const rt = document.createElement('span');
                    rt.style.cssText = 'flex-shrink:0;color:' + (c.ok ? '#34d399' : (statusNum === 503 || statusNum === 429 ? '#fbbf24' : '#f87171')) + ';';
                    const msNum = Number(c.ms);
                    const secStr = (Number.isFinite(msNum) && msNum > 0) ? ` ${(msNum / 1000).toFixed(1)}s` : '';
                    rt.textContent = c.ok ? `✓ ${Number.isFinite(statusNum) && statusNum > 0 ? statusNum : 200}${secStr}` : `✕ ${c.status || 'err'}${secStr}`;
                    lr.append(lf, rt);
                    logsList.append(lr);
                }
            } else {
                logsDet.style.display = 'none';
            }
        }

        // Clean spatial separation:
        // Card 1 (#tk-add-conn-card): "Подключение моделей" (3 equal buttons, NO Gemini badge, form expands RIGHT BELOW!)
        // Card 2 (#tk-ext-prov-card): "Подключённые модели" (separate card listing active/saved connections!)
        const addConnTitle = document.getElementById('tk-add-conn-title');
        const addConnHint = document.getElementById('tk-add-conn-hint');
        const addConnBody = document.getElementById('tk-add-conn-body');
        const extCard = document.getElementById('tk-ext-prov-card');
        const extTitle = document.getElementById('tk-ext-prov-title');
        const extBadge = document.getElementById('tk-ext-prov-badge');
        const extHint = document.getElementById('tk-ext-prov-hint');
        const extBody = document.getElementById('tk-ext-prov-body');
        const advSum = document.getElementById('tk-byok-adv-summary');
        const swTwo = document.getElementById('tk-sw-twophase');
        if (advSum) advSum.textContent = isRuUi ? 'Расширенные настройки ▾' : 'Advanced settings ▾';
        const ps = st && st.providerSettings && st.providerSettings.ok ? st.providerSettings : null;
        if (swTwo && ps) {
            const tpOn = ps.twoPhase !== false;
            swTwo.classList.toggle('active', tpOn);
            swTwo.setAttribute('aria-checked', String(tpOn));
            if (!swTwo.dataset.wired) {
                swTwo.dataset.wired = '1';
                const rowTp = document.getElementById('tk-row-twophase');
                (rowTp || swTwo).addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    const nv = !swTwo.classList.contains('active');
                    swTwo.classList.toggle('active', nv);
                    swTwo.setAttribute('aria-checked', String(nv));
                    try {
                        await fetch('http://127.0.0.1:39228/api/crossmem/providers', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ twoPhase: nv })
                        });
                    } catch (e) {}
                });
            }
        }
        const tabAiLbl = document.getElementById('agy-tab-ai-lbl');
        if (tabAiLbl) tabAiLbl.textContent = isRuUi ? 'Модели' : 'Models';

        const curProv = String(ps?.provider || (configured ? 'byok-gemini' : 'off'));
        const activeCid = String(ps?.activeConnectionId || '');
        const conns = Array.isArray(ps?.connections) ? ps.connections : [];
        const cliToolsMap = (ps && ps.cliTools && typeof ps.cliTools === 'object') ? ps.cliTools : {};
        const cliRouting = (ps && ps.routing && typeof ps.routing === 'object') ? ps.routing : {};
        const enabledCliArr = Array.isArray(cliRouting.cliEnabled) ? cliRouting.cliEnabled : [];
        const detectedCliKeys = ['agy', 'codex', 'gemini', 'claude'].filter((r) => Boolean(cliToolsMap[r]?.installed));
        const totalConns = (configured ? 1 : 0) + conns.length + enabledCliArr.length;
        const secByokEl = document.getElementById('tk-sec-byok');
        if (secByokEl) {
            secByokEl.textContent = isRuUi ? 'Google Gemini API · лимиты' : 'Google Gemini API · usage';
        }
        const profLblEl = document.getElementById('tk-agy-profile-lbl');
        const profApplyBtn = document.getElementById('tk-agy-apply-all-btn');
        if (profLblEl) {
            profLblEl.textContent = isRuUi
                ? 'Профиль: AntiGravity · независимо от других IDE'
                : 'Profile: AntiGravity · independent per IDE';
        }
        if (profApplyBtn) {
            if (!profApplyBtn.dataset.busy) {
                profApplyBtn.textContent = isRuUi ? 'Применить ко всем IDE' : 'Apply to all IDEs';
            }
            if (!profApplyBtn.dataset.bound) {
                profApplyBtn.dataset.bound = '1';
                profApplyBtn.addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    const ruNow = typeof window !== 'undefined' && (window.__AGY_LANG__ === 'ru' || isRuUi);
                    profApplyBtn.dataset.busy = '1';
                    profApplyBtn.disabled = true;
                    try {
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/apply-profile-all', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ sections: ['chronicle'] }),
                        });
                        const d = await r.json().catch(() => ({}));
                        profApplyBtn.textContent = d?.ok
                            ? (ruNow ? '✓ Применено ко всем IDE' : '✓ Applied to all IDEs')
                            : (ruNow ? 'Ошибка' : 'Error');
                    } catch {
                        profApplyBtn.textContent = ruNow ? 'Ошибка' : 'Error';
                    } finally {
                        setTimeout(() => {
                            delete profApplyBtn.dataset.busy;
                            profApplyBtn.disabled = false;
                            profApplyBtn.textContent = (typeof window !== 'undefined' && window.__AGY_LANG__ === 'ru') || isRuUi
                                ? 'Применить ко всем IDE'
                                : 'Apply to all IDEs';
                        }, 1800);
                    }
                });
            }
        }

        // ---- CARD 1: "Подключение моделей" (3 equal buttons + inline form RIGHT underneath!) ----
        if (addConnBody) {
            if (addConnTitle) addConnTitle.textContent = isRuUi ? 'Подключение моделей' : 'Connect models';
            if (addConnHint) addConnHint.textContent = isRuUi
                ? 'Выберите стандарт API, чтобы добавить облачную или локальную модель.'
                : 'Choose an API standard to add a cloud or local model.';
            const aeAdd = document.activeElement;
            const typingAdd = Boolean(aeAdd && addConnBody.contains(aeAdd) && /^(INPUT|TEXTAREA|SELECT)$/i.test(aeAdd.tagName));
            const addProto = String(addConnBody.dataset.addProto || '');
            const addSig = JSON.stringify({ ru: isRuUi, addProto, gAdd: Boolean(byokShowAddForm) });
            if (!typingAdd && addConnBody.dataset.sig !== addSig) {
                addConnBody.dataset.sig = addSig;
                addConnBody.replaceChildren();

                const pGrid = document.createElement('div');
                pGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;';
                const protoBtns = [
                    ['gemini', '+ Gemini API', isRuUi ? 'Google AI Studio (есть бесплатный тариф + Decision 1)' : 'Google AI Studio (free tier + Decision 1)', byokShowAddForm],
                    ['openai-compat', isRuUi ? '+ OpenAI / ПК' : '+ OpenAI / Local', isRuUi ? 'Любой OpenAI-совместимый API: облако или локальный сервер (/v1)' : 'Any OpenAI-compatible cloud or local server (/v1)', addProto === 'openai-compat'],
                    ['anthropic', '+ Anthropic', isRuUi ? 'Anthropic Claude API (/v1/messages)' : 'Anthropic Claude API (/v1/messages)', addProto === 'anthropic'],
                ];
                for (const [pk, pl, pt, isActBtn] of protoBtns) {
                    const pb = document.createElement('button');
                    pb.type = 'button';
                    pb.className = 'agy-mod-app-btn';
                    pb.dataset.protoBtn = pk;
                    pb.style.cssText = 'padding:7px 5px;font-size:10.5px;font-weight:600;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:8px;'
                        + (isActBtn ? 'border-color:rgba(52,211,153,0.68);color:#34d399;background:rgba(16,185,129,0.13);' : '');
                    pb.textContent = pl;
                    pb.title = pt;
                    pb.addEventListener('click', (ev) => {
                        ev.stopPropagation();
                        if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
                        if (pk === 'gemini') {
                            addConnBody.dataset.addProto = '';
                            byokShowAddForm = !byokShowAddForm;
                            setByokMsg('', '');
                            addConnBody.dataset.sig = '';
                            renderByokPanel();
                            if (byokShowAddForm) {
                                const inp = document.getElementById('tk-byok-key-inp');
                                if (inp) setTimeout(() => inp.focus(), 40);
                            }
                        } else {
                            byokShowAddForm = false;
                            setByokMsg('', '');
                            addConnBody.dataset.addProto = (addProto === pk) ? '' : pk;
                            addConnBody.dataset.sig = '';
                            renderByokPanel();
                        }
                    });
                    pGrid.append(pb);
                }
                addConnBody.append(pGrid);

                if (addProto === 'openai-compat' || addProto === 'anthropic') {
                    const fMsg = document.createElement('div');
                    fMsg.className = 'agy-byok-msg';
                    fMsg.style.display = 'none';
                    const formWrap = document.createElement('div');
                    formWrap.id = 'tk-new-conn-form';
                    formWrap.className = 'agy-byok-add-form';
                    formWrap.style.cssText = 'margin-top:6px;padding-top:7px;border-top:1px solid rgba(160,174,192,0.16);';

                    const fHdr = document.createElement('div');
                    fHdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;';
                    const fTitle = document.createElement('strong');
                    fTitle.style.fontSize = '11px';
                    fTitle.textContent = addProto === 'anthropic'
                        ? (isRuUi ? 'Новое подключение · Anthropic API' : 'New connection · Anthropic API')
                        : (isRuUi ? 'Новое подключение · OpenAI-совм. API' : 'New connection · OpenAI-compat API');
                    const fClose = document.createElement('button');
                    fClose.type = 'button'; fClose.className = 'agy-byok-del-btn'; fClose.textContent = '✕';
                    fClose.addEventListener('click', (ev) => {
                        ev.stopPropagation();
                        if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
                        addConnBody.dataset.addProto = '';
                        addConnBody.dataset.sig = '';
                        renderByokPanel();
                    });
                    fHdr.append(fTitle, fClose);

                    const mkField = (lbl, el) => {
                        const f = document.createElement('div'); f.className = 'agy-byok-field';
                        const sp = document.createElement('span'); sp.className = 'agy-byok-field-lbl agy-byok-field-opt';
                        sp.textContent = lbl; f.append(sp, el); return f;
                    };
                    const nameInp = document.createElement('input'); nameInp.className = 'agy-byok-inp'; nameInp.type = 'text'; nameInp.maxLength = 40;
                    nameInp.dataset.draftField = '1';
                    nameInp.placeholder = addProto === 'anthropic'
                        ? (isRuUi ? 'Напр. Рабочий Claude' : 'e.g. Work Claude')
                        : (isRuUi ? 'Напр. Рабочий OpenAI / Домашний ПК' : 'e.g. Work OpenAI / Local PC');
                    const defaultBaseUrl = addProto === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com/v1';
                    const uInp = document.createElement('input'); uInp.className = 'agy-byok-inp'; uInp.type = 'text'; uInp.spellcheck = false;
                    uInp.value = defaultBaseUrl;
                    uInp.dataset.defaultUrl = defaultBaseUrl;
                    uInp.placeholder = addProto === 'anthropic' ? 'https://api.anthropic.com' : 'https://.../v1  или  http://127.0.0.1:11434/v1';
                    const kInp = document.createElement('input'); kInp.className = 'agy-byok-inp'; kInp.type = 'password'; kInp.autocomplete = 'off'; kInp.spellcheck = false;
                    kInp.dataset.draftField = '1';
                    kInp.placeholder = addProto === 'anthropic' ? 'sk-ant-...' : (isRuUi ? 'API-ключ (для локального сервера можно пустой)' : 'API key (optional for local server)');
                    const lInp = document.createElement('input'); lInp.className = 'agy-byok-inp'; lInp.type = 'text';
                    lInp.dataset.draftField = '1';
                    lInp.placeholder = addProto === 'anthropic' ? 'claude-haiku-4-5' : 'gpt-4.1-mini / deepseek-chat / local-model';
                    const bInp = document.createElement('input'); bInp.className = 'agy-byok-inp'; bInp.type = 'text';
                    bInp.dataset.draftField = '1';
                    bInp.placeholder = isRuUi ? 'та же или легче' : 'same or lighter';
                    const hdrInp = document.createElement('textarea'); hdrInp.className = 'agy-byok-inp'; hdrInp.rows = 2; hdrInp.style.resize = 'vertical';
                    hdrInp.dataset.draftField = '1';
                    hdrInp.placeholder = 'X-Custom-Header: value';
                    const ctxInp = document.createElement('input'); ctxInp.className = 'agy-byok-inp'; ctxInp.type = 'number'; ctxInp.dataset.draftField = '1'; ctxInp.placeholder = 'auto (напр. 128000)';
                    const tpmInp = document.createElement('input'); tpmInp.className = 'agy-byok-inp'; tpmInp.type = 'number'; tpmInp.dataset.draftField = '1'; tpmInp.placeholder = 'auto (напр. 60000)';
                    let discCtxVal = 0;

                    const chipsWrap = document.createElement('div');
                    chipsWrap.className = 'agy-ext-chips';
                    const uRow = document.createElement('div');
                    uRow.style.cssText = 'display:flex;gap:6px;align-items:flex-end;';
                    const uf = mkField('Base URL', uInp); uf.style.flex = '1';
                    const bDisc = document.createElement('button');
                    bDisc.type = 'button'; bDisc.className = 'update-action-btn secondary';
                    bDisc.style.cssText = 'padding:6px 9px;font-size:10.5px;white-space:nowrap;';
                    bDisc.textContent = isRuUi ? 'Найти модели' : 'Discover';
                    bDisc.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        bDisc.disabled = true; bDisc.textContent = '…';
                        chipsWrap.replaceChildren();
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/models/discover', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ protocol: addProto, baseUrl: uInp.value.trim(), apiKey: kInp.value.trim(), customHeaders: hdrInp.value })
                            });
                            const d = await r.json();
                            if (d && d.ok && Array.isArray(d.models) && d.models.length) {
                                fMsg.style.display = 'block';
                                fMsg.textContent = isRuUi ? `✓ Найдено моделей: ${d.models.length}` : `✓ Found ${d.models.length} models`;
                                for (const m of d.models.slice(0, 12)) {
                                    const ch = document.createElement('button');
                                    ch.type = 'button'; ch.className = 'agy-ext-chip';
                                    ch.textContent = m.contextWindow ? `${m.name} (${Math.round(m.contextWindow / 1000)}k)` : m.name;
                                    ch.addEventListener('click', (cev) => {
                                        cev.stopPropagation();
                                        lInp.value = m.name;
                                        if (!bInp.value) bInp.value = m.name;
                                        if (m.contextWindow) { discCtxVal = m.contextWindow; if (!ctxInp.value) ctxInp.placeholder = `auto (${m.contextWindow})`; }
                                    });
                                    chipsWrap.append(ch);
                                }
                            } else {
                                fMsg.style.display = 'block';
                                fMsg.textContent = '✕ ' + (d?.error || (isRuUi ? 'Список моделей недоступен — введите имя вручную' : 'Discovery failed — type model manually'));
                            }
                        } catch (e) { fMsg.style.display = 'block'; fMsg.textContent = '✕ ' + String(e.message || e); }
                        finally { bDisc.disabled = false; bDisc.textContent = isRuUi ? 'Найти модели' : 'Discover'; }
                    });
                    uRow.append(uf, bDisc);

                    const g2 = document.createElement('div'); g2.className = 'agy-ext-grid2';
                    g2.append(
                        mkField(isRuUi ? 'Основная модель' : 'Primary model', lInp),
                        mkField(isRuUi ? 'Фоновая (необяз.)' : 'Background (opt.)', bInp)
                    );

                    const adv = document.createElement('details');
                    adv.style.cssText = 'margin-top:2px;';
                    const as = document.createElement('summary');
                    as.className = 'agy-adv-summary';
                    as.style.fontSize = '10px';
                    as.textContent = isRuUi ? 'Доп. заголовки, контекст и TPM ▾' : 'Extra headers, context & TPM ▾';
                    const aBox = document.createElement('div');
                    aBox.className = 'agy-byok-add-form';
                    aBox.style.marginTop = '5px';
                    const lim2 = document.createElement('div'); lim2.className = 'agy-ext-grid2';
                    lim2.append(mkField(isRuUi ? 'Контекст (токены)' : 'Context tokens', ctxInp), mkField('TPM (ток/мин)', tpmInp));
                    aBox.append(mkField(isRuUi ? 'Доп. HTTP-заголовки' : 'Custom HTTP headers', hdrInp), lim2);
                    adv.append(as, aBox);

                    const bSaveC = document.createElement('button');
                    bSaveC.type = 'button'; bSaveC.className = 'update-action-btn primary agy-vec-btn';
                    bSaveC.textContent = isRuUi ? '✓ Сохранить и выбрать' : '✓ Save & activate';
                    bSaveC.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
                        bSaveC.disabled = true; fMsg.style.display = 'block';
                        fMsg.textContent = isRuUi ? 'Сохраняю подключение…' : 'Saving connection…';
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/connections', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    label: nameInp.value.trim(),
                                    protocol: addProto,
                                    baseUrl: uInp.value.trim(),
                                    apiKey: kInp.value.trim(),
                                    liveModel: lInp.value.trim(),
                                    backgroundModel: bInp.value.trim(),
                                    customHeaders: hdrInp.value.trim(),
                                    contextWindow: Number(ctxInp.value || 0),
                                    tpmLimit: Number(tpmInp.value || 0),
                                    discoveredContextWindow: discCtxVal,
                                    activate: true,
                                })
                            });
                            const d = await r.json();
                            if (d && d.ok) {
                                addConnBody.dataset.addProto = '';
                                addConnBody.dataset.sig = '';
                                if (extBody) extBody.dataset.sig = '';
                                void fetchByokStatus();
                            } else {
                                fMsg.textContent = '✕ ' + (d?.error || 'Error');
                            }
                        } catch (e) { fMsg.textContent = '✕ ' + String(e.message || e); }
                        finally { bSaveC.disabled = false; }
                    });

                    formWrap.append(
                        fHdr,
                        mkField(isRuUi ? 'Название (метка)' : 'Connection label', nameInp),
                        uRow,
                        chipsWrap,
                        mkField('API Key', kInp),
                        g2,
                        adv,
                        bSaveC,
                        fMsg
                    );
                    addConnBody.append(formWrap);
                }
            }
        }

        // ---- CARD 2: "Подключённые модели" (completely separate card!) ----
        if (extCard && extBody) {
            extCard.style.display = (totalConns > 0 || detectedCliKeys.length > 0) ? 'flex' : 'none';
            if (extTitle) extTitle.textContent = isRuUi ? 'Подключённые модели и подписки CLI' : 'Connected models & CLI subscriptions';
            if (extHint) extHint.textContent = isRuUi
                ? 'Активное подключение или подписка CLI используется для «Памяти проекта» и «Умного сжатия».'
                : 'Active API connection or CLI subscription powers Project Memory & Smart Compact.';
            if (extBadge) extBadge.textContent = String(totalConns);

            const ae = document.activeElement;
            const typingInside = Boolean(ae && extBody.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName));
            const pmEnabledNow = Boolean(cfg.projectMemoryEnabled === true);
            const sig = JSON.stringify({
                ru: isRuUi,
                p: curProv,
                cid: activeCid,
                gm: ps?.model || 'auto',
                kc: keys.length,
                cs: conns.map((c) => `${c.id}:${c.label}:${c.protocol}:${c.liveModel}:${c.apiKeyMasked}`),
                cliD: detectedCliKeys,
                cliE: enabledCliArr,
                cliM: cliRouting.cliModels || {},
                cliT: cliRouting.byTask || {},
                cliW: cliRouting.keepWarm !== false,
                wfm: Boolean(ps?.waitForFreshMemory),
                cfgd: configured,
                pm: pmEnabledNow,
            });
            if (!typingInside && extBody.dataset.sig !== sig) {
                extBody.dataset.sig = sig;
                extBody.replaceChildren();
                const msgEl = document.createElement('div');
                msgEl.className = 'agy-byok-msg';
                msgEl.style.display = 'none';

                if (configured) {
                    const gRow = document.createElement('div');
                    gRow.className = 'agy-conn-row' + (curProv === 'byok-gemini' && !activeCid ? ' active' : '');
                    const gl = document.createElement('span');
                    gl.style.cssText = 'display:inline-flex;align-items:center;gap:6px;min-width:0;';
                    const gd = document.createElement('span');
                    gd.className = 'agy-vec-dot ' + (curProv === 'byok-gemini' && !activeCid ? 'ready' : '');
                    const gn = document.createElement('span');
                    gn.style.fontWeight = '600';
                    gn.textContent = 'Google Gemini API';
                    const gt = document.createElement('span');
                    gt.className = 'agy-conn-tag';
                    gt.textContent = keys.length > 1 ? (isRuUi ? `${keys.length} ключ.` : `${keys.length} keys`) : 'Gemini';
                    gl.append(gd, gn, gt);
                    const gr = document.createElement('span');
                    gr.style.cssText = 'display:inline-flex;align-items:center;gap:5px;flex-shrink:0;';
                    if (curProv === 'byok-gemini' && !activeCid) {
                        const aTag = document.createElement('span');
                        aTag.style.cssText = 'font-size:10px;color:#34d399;font-weight:600;';
                        aTag.textContent = isRuUi ? 'Активен' : 'Active';
                        gr.append(aTag);
                    } else {
                        const bUse = document.createElement('button');
                        bUse.type = 'button'; bUse.className = 'agy-mod-app-btn';
                        bUse.textContent = isRuUi ? 'Выбрать' : 'Use';
                        bUse.addEventListener('click', async (ev) => {
                            ev.stopPropagation();
                            if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
                            bUse.disabled = true;
                            try {
                                const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers', {
                                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ provider: 'byok-gemini', activeConnectionId: '' })
                                });
                                if (!r.ok) throw new Error('HTTP ' + r.status);
                                extBody.dataset.sig = '';
                                void fetchByokStatus();
                            } catch (e) { msgEl.style.display = 'block'; msgEl.textContent = '✕ ' + String(e.message || e); bUse.disabled = false; }
                        });
                        gr.append(bUse);
                    }
                    gRow.append(gl, gr);
                    extBody.append(gRow);

                    if (curProv === 'byok-gemini' && !activeCid) {
                        const mSel = document.createElement('select');
                        mSel.className = 'agy-chr-select';
                        mSel.name = 'ai-tab-gemini-model';
                        mSel.style.width = '100%';
                        const gChoices = isRuUi
                            ? [
                                ['auto', 'Авто-каскад (3.5 Flash Lite → 3.1 → Gemma 4)'],
                                ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite (500/сут · быстрая + vision)'],
                                ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash Lite (500/сут · быстрая + vision)'],
                                ['gemma-4-31b-it', 'Gemma 4 31B (14.4k/сут · 16k TPM · фон)'],
                                ['gemma-4-26b-a4b-it', 'Gemma 4 26B A4B (14.4k/сут · резерв)'],
                            ]
                            : [
                                ['auto', 'Auto cascade (3.5 Flash Lite → 3.1 → Gemma 4)'],
                                ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite (500/day · vision)'],
                                ['gemini-3.1-flash-lite', 'Gemini 3.1 Flash Lite (500/day · vision)'],
                                ['gemma-4-31b-it', 'Gemma 4 31B (14.4k/day · background)'],
                                ['gemma-4-26b-a4b-it', 'Gemma 4 26B A4B (14.4k/day · fallback)'],
                            ];
                        const curM = String(ps?.model || 'auto');
                        for (const [mv, ml] of gChoices) {
                            const o = document.createElement('option'); o.value = mv; o.textContent = ml;
                            if (mv === curM) o.selected = true;
                            mSel.append(o);
                        }
                        mSel.addEventListener('change', async (ev) => {
                            ev.stopPropagation();
                            await fetch('http://127.0.0.1:39228/api/crossmem/set-model', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ model: mSel.value })
                            });
                            msgEl.style.display = 'block';
                            msgEl.textContent = isRuUi ? '✓ Модель по умолчанию сохранена.' : '✓ Default model saved.';
                            extBody.dataset.sig = '';
                            void fetchByokStatus();
                        });
                        extBody.append(mSel);
                    }
                }

                for (const c of conns) {
                    const isAct = activeCid === c.id;
                    const cr = document.createElement('div');
                    cr.className = 'agy-conn-row' + (isAct ? ' active' : '');
                    const cl = document.createElement('div');
                    cl.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:1px;';
                    const cTop = document.createElement('span');
                    cTop.style.cssText = 'display:inline-flex;align-items:center;gap:5px;min-width:0;';
                    const cd = document.createElement('span');
                    cd.className = 'agy-vec-dot ' + (isAct ? 'ready' : '');
                    const cn = document.createElement('span');
                    cn.style.cssText = 'font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                    cn.textContent = c.label;
                    const ct = document.createElement('span');
                    ct.className = 'agy-conn-tag';
                    ct.textContent = c.protocol === 'anthropic' ? 'Anthropic' : 'OpenAI API';
                    cTop.append(cd, cn, ct);
                    const cSub = document.createElement('span');
                    cSub.style.cssText = 'font-size:9.8px;color:var(--muted-foreground,#9aa0a6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
                    cSub.textContent = [c.liveModel || 'default', c.hasKey ? c.apiKeyMasked : (isRuUi ? 'без ключа' : 'no key')].join(' · ');
                    cl.append(cTop, cSub);
                    const crt = document.createElement('span');
                    crt.style.cssText = 'display:inline-flex;align-items:center;gap:4px;flex-shrink:0;';
                    if (isAct) {
                        const aTag = document.createElement('span');
                        aTag.style.cssText = 'font-size:10px;color:#34d399;font-weight:600;margin-right:2px;';
                        aTag.textContent = isRuUi ? 'Активен' : 'Active';
                        crt.append(aTag);
                    } else {
                        const bUse = document.createElement('button');
                        bUse.type = 'button'; bUse.className = 'agy-mod-app-btn';
                        bUse.textContent = isRuUi ? 'Выбрать' : 'Use';
                        bUse.addEventListener('click', async (ev) => {
                            ev.stopPropagation();
                            if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
                            bUse.disabled = true;
                            try {
                                const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers', {
                                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ activeConnectionId: c.id })
                                });
                                if (!r.ok) throw new Error('HTTP ' + r.status);
                                extBody.dataset.sig = '';
                                void fetchByokStatus();
                            } catch (e) { msgEl.style.display = 'block'; msgEl.textContent = '✕ ' + String(e.message || e); bUse.disabled = false; }
                        });
                        crt.append(bUse);
                    }
                    const bT = document.createElement('button');
                    bT.type = 'button'; bT.className = 'agy-mod-app-btn';
                    bT.textContent = isRuUi ? 'Тест' : 'Test';
                    bT.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        bT.disabled = true; msgEl.style.display = 'block';
                        msgEl.textContent = isRuUi ? `Проверяю «${c.label}»…` : `Testing "${c.label}"…`;
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers/test', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ provider: c.protocol, connectionId: c.id, model: c.liveModel || undefined })
                            });
                            const d = await r.json();
                            msgEl.textContent = d && d.ok
                                ? `✓ ${c.label}: OK (${d.elapsedMs || 0} ${isRuUi ? 'мс' : 'ms'})`
                                : `✕ ${c.label}: ${d?.error || 'error'}`;
                        } catch (e) { msgEl.textContent = '✕ ' + String(e.message || e); }
                        finally { bT.disabled = false; }
                    });
                    const bDel = document.createElement('button');
                    bDel.type = 'button'; bDel.className = 'agy-byok-del-btn'; bDel.textContent = '✕';
                    bDel.title = isRuUi ? 'Удалить подключение' : 'Delete connection';
                    bDel.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
                        bDel.disabled = true;
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/connections/delete', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ id: c.id })
                            });
                            if (!r.ok) throw new Error('HTTP ' + r.status);
                            extBody.dataset.sig = '';
                            void fetchByokStatus();
                        } catch (e) { msgEl.style.display = 'block'; msgEl.textContent = '✕ ' + String(e.message || e); bDel.disabled = false; }
                    });
                    crt.append(bT, bDel);
                    cr.append(cl, crt);
                    extBody.append(cr);
                }

                // ---- Subscription CLIs (Hot Persistent Daemon Pool) + Per-Task Tandem ----
                const cliBox = document.createElement('div');
                cliBox.style.cssText = 'margin-top:6px;padding-top:7px;border-top:1px solid var(--border,rgba(255,255,255,0.08));display:flex;flex-direction:column;gap:5px;';
                const cliHdr = document.createElement('div');
                cliHdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;';
                const cliTitle = document.createElement('span');
                cliTitle.style.cssText = 'font-size:11px;font-weight:600;color:var(--foreground,#e2e8f0);';
                cliTitle.textContent = isRuUi ? '⚡ Подписки CLI и тандем задач' : '⚡ Subscription CLIs & Task Tandem';
                const cliTagWrap = document.createElement('span');
                cliTagWrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
                const cliRefreshBtn = document.createElement('button');
                cliRefreshBtn.type = 'button';
                cliRefreshBtn.className = 'agy-mod-app-btn';
                cliRefreshBtn.id = 'tk-cli-refresh-models-btn';
                cliRefreshBtn.style.cssText = 'padding:1px 5px;font-size:10px;line-height:1.2;';
                cliRefreshBtn.textContent = '↻';
                cliRefreshBtn.title = isRuUi ? 'Обновить список моделей из локальных CLI' : 'Refresh live model list from local CLIs';
                cliRefreshBtn.addEventListener('click', async (ev) => {
                    ev.stopPropagation();
                    cliRefreshBtn.disabled = true;
                    cliRefreshBtn.textContent = '…';
                    try {
                        const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers?refreshCli=1&cb=' + Date.now(), { cache: 'no-store' });
                        if (r.ok) {
                            const freshPs = await r.json();
                            if (lastByokStatus && freshPs && freshPs.ok !== false) {
                                lastByokStatus.providerSettings = freshPs;
                            }
                            extBody.dataset.sig = '';
                            renderByokPanel();
                        }
                    } catch (e) {} finally {
                        cliRefreshBtn.disabled = false;
                        cliRefreshBtn.textContent = '↻';
                    }
                });
                const cliTag = document.createElement('span');
                cliTag.className = 'agy-conn-tag';
                const hotBrokerPort = Number(ps?.hotPool?.brokerPort || 0);
                cliTag.textContent = hotBrokerPort ? (isRuUi ? 'горячий пул' : 'warm pool') : 'CLI';
                cliTagWrap.append(cliRefreshBtn, cliTag);
                cliHdr.append(cliTitle, cliTagWrap);
                cliBox.append(cliHdr);

                const cliSub = document.createElement('div');
                cliSub.style.cssText = 'font-size:10px;line-height:1.35;color:var(--muted-foreground,#9aa0a6);';
                cliSub.textContent = isRuUi
                    ? 'Используйте свою подписку (agy / Codex / Gemini / Claude) без API-ключей — или в тандеме с Gemini Decision API (0.4 с на радар + ~3.5 с на Летописца).'
                    : 'Use your subscription CLI (agy / Codex / Gemini / Claude) with zero API keys — or in tandem with Gemini Decision API.';
                cliBox.append(cliSub);

                const cliFallbackDefaults = { agy: 'gemini-4-hydrogen-low', codex: '', gemini: '', claude: 'haiku' };
                const cliNames = { agy: 'AntiGravity CLI (agy)', codex: 'Codex CLI', gemini: 'Gemini CLI', claude: 'Claude CLI' };
                const cliEnSet = new Set(enabledCliArr);
                const cliChkEls = {};
                const cliModEls = {};

                for (const rk of ['agy', 'codex', 'gemini', 'claude']) {
                    const info = cliToolsMap[rk] || {};
                    const isInst = Boolean(info.installed);
                    if (!isInst && !cliEnSet.has(rk)) continue;
                    const row = document.createElement('div');
                    row.className = 'agy-conn-row' + (cliEnSet.has(rk) ? ' active' : '');
                    row.style.cssText += ';flex-wrap:wrap;gap:4px;';
                    const lbl = document.createElement('label');
                    lbl.style.cssText = 'display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-size:11px;font-weight:600;min-width:0;';
                    const chk = document.createElement('input');
                    chk.type = 'checkbox';
                    chk.checked = cliEnSet.has(rk);
                    cliChkEls[rk] = chk;
                    const dot = document.createElement('span');
                    dot.className = 'agy-vec-dot ' + (isInst ? 'ready' : '');
                    lbl.append(chk, dot, document.createTextNode(cliNames[rk]));

                    const right = document.createElement('span');
                    right.style.cssText = 'display:inline-flex;align-items:center;gap:4px;margin-left:auto;';
                    const liveList = Array.isArray(info.models) && info.models.length
                        ? info.models
                        : [{ id: cliFallbackDefaults[rk], label: cliFallbackDefaults[rk] || 'Default' }];
                    const recDefault = info.defaultModel !== undefined ? info.defaultModel : cliFallbackDefaults[rk];
                    const savedVal = cliRouting.cliModels && cliRouting.cliModels[rk] !== undefined ? cliRouting.cliModels[rk] : undefined;
                    const curVal = (savedVal !== undefined && (cliEnSet.has(rk) || liveList.some((m) => m.id === savedVal)))
                        ? savedVal
                        : recDefault;
                    const mSel = document.createElement('select');
                    mSel.id = `tk-cli-model-${rk}`;
                    mSel.className = 'agy-chr-select';
                    mSel.style.cssText = 'width:154px;max-width:44vw;padding:2px 5px;font-size:10.5px;';
                    if (info.modelsSource) mSel.title = (isRuUi ? 'Источник моделей: ' : 'Model source: ') + info.modelsSource;
                    if (curVal && !liveList.some((m) => m.id === curVal)) {
                        const co = document.createElement('option');
                        co.value = curVal;
                        co.textContent = `${curVal} (${isRuUi ? 'сохр.' : 'saved'})`;
                        co.selected = true;
                        mSel.append(co);
                    }
                    for (const m of liveList) {
                        const opt = document.createElement('option');
                        opt.value = m.id;
                        opt.textContent = m.label || m.id || 'Default';
                        if (m.id === curVal) opt.selected = true;
                        mSel.append(opt);
                    }
                    cliModEls[rk] = mSel;

                    const bT = document.createElement('button');
                    bT.type = 'button'; bT.className = 'agy-mod-app-btn';
                    bT.textContent = isRuUi ? 'Тест' : 'Test';
                    bT.disabled = !isInst;
                    bT.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        bT.disabled = true;
                        msgEl.style.display = 'block';
                        msgEl.textContent = isRuUi ? `Проверяю ${cliNames[rk]}…` : `Testing ${cliNames[rk]}…`;
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/cli-test', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ runner: rk, model: mSel.value.trim() })
                            });
                            const d = await r.json();
                            msgEl.textContent = d && d.ok
                                ? `✓ ${cliNames[rk]}: OK (${((d.elapsedMs || 0) / 1000).toFixed(1)} ${isRuUi ? 'с' : 's'}${d.warm ? (isRuUi ? ', горячий' : ', warm') : ''})`
                                : `✕ ${cliNames[rk]}: ${d?.error || 'error'}`;
                        } catch (e) { msgEl.textContent = '✕ ' + String(e.message || e); }
                        finally { bT.disabled = false; }
                    });
                    right.append(mSel, bT);
                    row.append(lbl, right);
                    cliBox.append(row);
                }

                if (detectedCliKeys.length === 0) {
                    const noCli = document.createElement('div');
                    noCli.style.cssText = 'font-size:10.5px;color:var(--muted-foreground,#9aa0a6);padding:2px 0;';
                    noCli.textContent = isRuUi ? 'Локальные CLI (agy / codex / gemini / claude) на этом ПК не найдены.' : 'No local CLIs (agy / codex / gemini / claude) detected.';
                    cliBox.append(noCli);
                } else {
                    const roleGrid = document.createElement('div');
                    roleGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:2px;';
                    const mkRoleSel = (labelTxt, curVal, optsList) => {
                        const w = document.createElement('label');
                        w.style.cssText = 'display:flex;flex-direction:column;gap:2px;font-size:9.8px;color:var(--muted-foreground,#9aa0a6);';
                        w.append(document.createTextNode(labelTxt));
                        const s = document.createElement('select');
                        s.className = 'agy-chr-select';
                        s.style.cssText = 'width:100%;font-size:10.2px;padding:2px 4px;';
                        for (const [ov, ol] of optsList) {
                            const o = document.createElement('option'); o.value = ov; o.textContent = ol;
                            if (ov === (curVal || '')) o.selected = true;
                            s.append(o);
                        }
                        w.append(s);
                        return { wrap: w, sel: s };
                    };
                    const commonOpts = [
                        ['', isRuUi ? 'Авто' : 'Auto'],
                        ['byok-gemini', 'Gemini API'],
                        ...detectedCliKeys.map((k) => [`cli:${k}`, `${k} CLI`]),
                    ];
                    const bt = cliRouting.byTask || {};
                    const rRad = mkRoleSel(isRuUi ? '🎯 Радар' : '🎯 Radar', bt.radar, commonOpts);
                    const rChr = mkRoleSel(isRuUi ? '🧠 Летописец' : '🧠 Chronicle', bt.chronicle, commonOpts);
                    const rCmp = mkRoleSel(isRuUi ? '✂️ Сжатие' : '✂️ Compact', bt.compact, commonOpts);
                    roleGrid.append(rRad.wrap, rChr.wrap, rCmp.wrap);
                    cliBox.append(roleGrid);

                    const optRow = document.createElement('div');
                    optRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:2px;';
                    const kwLbl = document.createElement('label');
                    kwLbl.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:10.2px;cursor:pointer;color:var(--muted-foreground,#9aa0a6);';
                    const kwChk = document.createElement('input');
                    kwChk.type = 'checkbox';
                    kwChk.checked = cliRouting.keepWarm !== false;
                    kwLbl.append(kwChk, document.createTextNode(isRuUi ? 'Горячий демон (автосон 15м)' : 'Warm daemon (15m idle sleep)'));

                    const bSaveCli = document.createElement('button');
                    bSaveCli.type = 'button';
                    bSaveCli.className = 'agy-mod-app-btn';
                    bSaveCli.style.cssText = 'color:#34d399;border-color:rgba(52,211,153,0.45);font-weight:600;';
                    bSaveCli.textContent = isRuUi ? 'Сохранить CLI / тандем' : 'Save CLI / tandem';
                    bSaveCli.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        bSaveCli.disabled = true;
                        const nextEnabled = Object.entries(cliChkEls).filter(([, el]) => el.checked).map(([k]) => k);
                        const nextModels = { ...(cliRouting.cliModels || {}) };
                        for (const [k, inp] of Object.entries(cliModEls)) nextModels[k] = inp.value.trim();
                        const nextByTask = {
                            radar: rRad.sel.value || '',
                            chronicle: rChr.sel.value || '',
                            compact: rCmp.sel.value || '',
                        };
                        const pri = [];
                        for (const e of nextEnabled) pri.push(`cli:${e}`);
                        if (configured) pri.push('byok-gemini');
                        const nextRouting = {
                            enabled: Boolean(nextEnabled.length || Object.values(nextByTask).some(Boolean)),
                            cliEnabled: nextEnabled,
                            cliModels: nextModels,
                            keepWarm: kwChk.checked,
                            priority: pri,
                            byTask: nextByTask,
                        };
                        const saveBody = { routing: nextRouting };
                        if (!configured && conns.length === 0 && nextEnabled.length > 0 && curProv === 'off') {
                            saveBody.provider = `cli:${nextEnabled[0]}`;
                        }
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/providers', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(saveBody)
                            });
                            if (!r.ok) throw new Error('HTTP ' + r.status);
                            msgEl.style.display = 'block';
                            msgEl.textContent = isRuUi ? '✓ Настройки CLI и тандема сохранены.' : '✓ CLI & tandem routing saved.';
                            extBody.dataset.sig = '';
                            void fetchByokStatus();
                        } catch (e) {
                            msgEl.style.display = 'block';
                            msgEl.textContent = '✕ ' + String(e.message || e);
                        } finally { bSaveCli.disabled = false; }
                    });
                    optRow.append(kwLbl, bSaveCli);
                    cliBox.append(optRow);
                }
                extBody.append(cliBox);

                if (totalConns > 0 && !pmEnabledNow) {
                    const pmHint = document.createElement('div');
                    pmHint.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;padding:6px 8px;border-radius:8px;border:1px solid rgba(52,211,153,0.28);background:rgba(16,185,129,0.06);font-size:10.5px;';
                    const pt = document.createElement('span');
                    pt.textContent = isRuUi ? 'Модель готова — включить «Память проекта»?' : 'Model ready — enable Project Memory?';
                    const pb = document.createElement('button');
                    pb.type = 'button'; pb.className = 'agy-mod-app-btn';
                    pb.style.cssText = 'color:#34d399;border-color:rgba(52,211,153,0.45);white-space:nowrap;';
                    pb.textContent = isRuUi ? 'Включить' : 'Enable';
                    pb.addEventListener('click', async (ev) => {
                        ev.stopPropagation();
                        pb.disabled = true;
                        try {
                            const r = await fetch('http://127.0.0.1:39228/api/crossmem/project-memory/toggle', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ enabled: true })
                            });
                            const j = await r.json().catch(() => ({}));
                            if (r.ok && j.ok) {
                                await fetch('http://127.0.0.1:39228/api/modules/toggle', {
                                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ id: 'project-memory', enabled: true })
                                });
                                api.saveSettings({ projectMemoryEnabled: true });
                                if (typeof window.__agy_sync_pm_visibility === 'function') window.__agy_sync_pm_visibility(true);
                                extBody.dataset.sig = '';
                                renderToolkitControls();
                            }
                        } finally { pb.disabled = false; }
                    });
                    pmHint.append(pt, pb);
                    extBody.append(pmHint);
                }

                extBody.append(msgEl);
            }
        }
        if (poolCfg) {
            poolCfg.style.display = configured ? 'block' : 'none';
        }
        if (rotBlock) {
            // Only show key switching mode when the user has 2+ keys (zero clutter for 1-key users!)
            rotBlock.style.display = (configured && keys.length >= 2) ? 'flex' : 'none';
        }
        if (st && configured) {
            const capNum = Number(st.softRpdLimit || 9500);
            if (valCapEl) valCapEl.textContent = tk('byokCapVal', { n: capNum.toLocaleString() });
            if (hintCapEl) {
                if (capNum <= 5000) hintCapEl.textContent = tk('byokCapHintLow');
                else if (capNum <= 10000) hintCapEl.textContent = tk('byokCapHintFree');
                else hintCapEl.textContent = tk('byokCapHintPaid');
            }
            if (hintRotEl) {
                hintRotEl.textContent = st.rotationMode === 'round-robin'
                    ? tk('byokRotHintRR')
                    : tk('byokRotHintFail');
            }
            document.querySelectorAll('#tk-seg-byok-rot .agy-seg-btn').forEach((b) => {
                b.classList.toggle('active', b.getAttribute('data-rot') === st.rotationMode);
            });
            document.querySelectorAll('#tk-seg-byok-cap .agy-seg-btn').forEach((b) => {
                b.classList.toggle('active', Number(b.getAttribute('data-cap')) === capNum);
            });
        }
        if (swRerank) {
            const on = configured && cfg.decisionRerankEnabled === true;
            swRerank.classList.toggle('active', on);
            swRerank.setAttribute('aria-checked', String(on));
        }
    }

    async function fetchByokStatus() {
        try {
            const resp = await fetch('http://127.0.0.1:39228/byok-status', { cache: 'no-store' });
            if (resp.status === 404) {
                byokUnavailable = true;
                renderByokPanel();
                return null;
            }
            if (!resp.ok) return null;
            byokUnavailable = false;
            lastByokStatus = await resp.json();
            renderToolkitControls();
            return lastByokStatus;
        } catch (e) {
            return null;
        }
    }

    function stopVectorPoll() {
        if (vectorPollTimer) {
            clearInterval(vectorPollTimer);
            vectorPollTimer = null;
        }
    }

    function renderVectorPanel() {
        const api = window.__agy_toolkit_api;
        if (!api) return;
        const cfg = api.getSettings();
        const swVec = document.getElementById('tk-sw-vector');
        const panel = document.getElementById('tk-vec-panel');
        const dotEl = document.getElementById('tk-vec-dot');
        const txtEl = document.getElementById('tk-vec-status-txt');
        const barWrap = document.getElementById('tk-vec-bar-wrap');
        const barFill = document.getElementById('tk-vec-bar-fill');
        const instBtn = document.getElementById('tk-vec-install-btn');
        const syncBtn = document.getElementById('tk-vec-sync-btn');
        const rmBtn = document.getElementById('tk-vec-remove-btn');
        const memBadge = document.getElementById('tk-mem-layers-badge');

        const vecOn = cfg.vectorEnabled === true;
        const embProv = ['onnx', 'ollama', 'gemini'].includes(cfg.embeddingProvider) ? cfg.embeddingProvider : 'onnx';
        const selModel = cfg.vectorModel === 'gemma-300m' ? 'gemma-300m' : 'e5-small';
        const ollamaEmbModel = String(cfg.ollamaEmbedModel || 'bge-m3').trim() || 'bge-m3';
        const st = lastVectorStatus;

        if (swVec) {
            swVec.classList.toggle('active', vecOn);
            swVec.setAttribute('aria-checked', String(vecOn));
        }

        document.querySelectorAll('#tk-seg-embed-prov .agy-seg-btn').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-provider') === embProv);
        });
        const segVecModel = document.getElementById('tk-seg-vec-model');
        const ollamaWrap = document.getElementById('tk-vec-ollama-wrap');
        const ollamaInp = document.getElementById('tk-vec-ollama-inp');
        const geminiNote = document.getElementById('tk-vec-gemini-note');
        if (segVecModel) segVecModel.style.display = embProv === 'onnx' ? '' : 'none';
        if (ollamaWrap) ollamaWrap.style.display = embProv === 'ollama' ? 'flex' : 'none';
        if (geminiNote) geminiNote.style.display = embProv === 'gemini' ? '' : 'none';
        if (ollamaInp && document.activeElement !== ollamaInp) ollamaInp.value = ollamaEmbModel;
        document.querySelectorAll('#tk-vec-ollama-presets [data-ollama-embed]').forEach((b) => {
            const isMatch = b.getAttribute('data-ollama-embed') === ollamaEmbModel;
            b.style.borderColor = isMatch ? 'rgba(52,211,153,0.65)' : '';
            b.style.color = isMatch ? '#6ee7b7' : '';
        });

        document.querySelectorAll('#tk-seg-vec-model .agy-seg-btn').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-model') === selModel);
        });

        const showPanel = vecOn || !!(st && (st.busy || st.runtimeInstalled));
        if (panel) panel.style.display = showPanel ? 'flex' : 'none';

        if (memBadge) {
            const parts = [cfg.smartSearch !== false ? 'FTS5+' : 'FTS5'];
            if (cfg.graphEnabled !== false) parts.push('Graph');
            if (vecOn && st && st.modelReady) parts.push(embProv === 'ollama' ? 'Ollama' : (embProv === 'gemini' ? 'Gemini' : 'AI'));
            if (cfg.decisionRerankEnabled === true) parts.push('Rerank');
            parts.push('MCP');
            memBadge.textContent = parts.join(' · ');
        }

        if (!showPanel) return;

        if (vectorStatusUnavailable) {
            if (dotEl) dotEl.className = 'agy-vec-dot err';
            if (txtEl) txtEl.textContent = tk('searchRestartHint');
            if (barWrap) barWrap.style.display = 'none';
            if (instBtn) instBtn.style.display = 'none';
            if (syncBtn) syncBtn.style.display = 'none';
            if (rmBtn) rmBtn.style.display = 'none';
            return;
        }

        const phase = st ? st.phase : 'idle';
        const isBusy = !!(st && st.busy);
        const selProfileInfo = (st && Array.isArray(st.profiles))
            ? st.profiles.find((p) => p.id === selModel)
            : null;
        const selCached = embProv !== 'onnx'
            ? true
            : !!(st && st.runtimeInstalled && (selProfileInfo ? selProfileInfo.cached : st.modelCached));
        const selReady = embProv !== 'onnx'
            ? !!(st && st.embeddingProvider === embProv && st.modelReady)
            : !!(st && (!st.embeddingProvider || st.embeddingProvider === 'onnx') && st.modelProfile === selModel && st.modelReady);

        if (dotEl) {
            dotEl.className = 'agy-vec-dot' + (isBusy ? ' busy' : (phase === 'error' ? ' err' : (selReady ? ' ready' : '')));
        }
        if (txtEl) {
            if (phase === 'installing_runtime') {
                txtEl.textContent = tk('vecInstallingRt');
            } else if (phase === 'downloading_model') {
                txtEl.textContent = tk('vecDownloading', { pct: Number(st.downloadPct || 0) });
            } else if (phase === 'indexing') {
                txtEl.textContent = tk('vecIndexing', {
                    done: Number(st.indexedDocs || 0),
                    total: Number(st.totalDocs || 0),
                    pct: Number(st.indexPct || 0)
                });
            } else if (phase === 'error' && st.lastError) {
                txtEl.textContent = String(st.lastError).slice(0, 68);
            } else if (selReady) {
                txtEl.textContent = tk('vecReady', { count: Number(st.indexedDocs || 0) });
            } else {
                txtEl.textContent = tk('vecNotInstalled');
            }
        }
        if (barWrap && barFill) {
            if (isBusy) {
                barWrap.style.display = '';
                const pct = phase === 'installing_runtime'
                    ? 15
                    : (phase === 'downloading_model' ? Math.max(8, Number(st.downloadPct || 0)) : Math.max(4, Number(st.indexPct || 0)));
                barFill.style.width = Math.min(100, pct) + '%';
            } else {
                barWrap.style.display = 'none';
            }
        }
        if (instBtn) {
            const needDownloadOrIndex = !isBusy && (!selCached || !selReady);
            instBtn.style.display = needDownloadOrIndex ? '' : 'none';
            instBtn.disabled = isBusy;
            instBtn.textContent = embProv === 'onnx' ? tk('vecDownloadBtn') : tk('vecSyncBtn');
        }
        if (syncBtn) {
            const canSyncMore = !isBusy && selReady && st && Number(st.totalDocs || 0) > Number(st.indexedDocs || 0);
            syncBtn.style.display = canSyncMore ? '' : 'none';
            syncBtn.disabled = isBusy;
            syncBtn.textContent = tk('vecSyncBtn');
        }
        if (rmBtn) {
            rmBtn.style.display = (embProv === 'onnx' && !isBusy && st && st.runtimeInstalled) ? '' : 'none';
            rmBtn.textContent = tk('vecRemoveBtn');
        }
    }

    async function fetchVectorStatus(allowPoll = false) {
        try {
            const api = window.__agy_toolkit_api;
            const cfg = api ? api.getSettings() : {};
            const embProv = ['onnx', 'ollama', 'gemini'].includes(cfg.embeddingProvider) ? cfg.embeddingProvider : 'onnx';
            const selModel = cfg.vectorModel === 'gemma-300m' ? 'gemma-300m' : 'e5-small';
            const ollamaM = encodeURIComponent(String(cfg.ollamaEmbedModel || 'bge-m3').trim() || 'bge-m3');
            const geminiM = encodeURIComponent(String(cfg.geminiEmbedModel || 'gemini-embedding-001').trim() || 'gemini-embedding-001');
            const resp = await fetch('http://127.0.0.1:39228/vector-status?model=' + encodeURIComponent(selModel) + '&provider=' + encodeURIComponent(embProv) + '&ollamaModel=' + ollamaM + '&geminiModel=' + geminiM, { cache: 'no-store' });
            if (resp.status === 404) {
                vectorStatusUnavailable = true;
                stopVectorPoll();
                renderVectorPanel();
                return null;
            }
            if (!resp.ok) return null;
            vectorStatusUnavailable = false;
            lastVectorStatus = await resp.json();
            renderVectorPanel();
            if (lastVectorStatus && lastVectorStatus.busy && wrapper.classList.contains('show-popup')) {
                if (allowPoll && !vectorPollTimer) {
                    vectorPollTimer = setInterval(() => { void fetchVectorStatus(false); }, 1200);
                }
            } else {
                stopVectorPoll();
            }
            return lastVectorStatus;
        } catch (e) {
            return null;
        }
    }

    function renderToolkitControls() {
        try { if (typeof renderAgyDiagnostics === 'function') renderAgyDiagnostics(); } catch (e) {}
        const api = window.__agy_toolkit_api;
        if (!api) return;
        const cfg = api.getSettings();
        const swCtx = document.getElementById('tk-sw-ctx-enable');
        const subCtx = document.getElementById('tk-ctx-sub');
        const swMini = document.getElementById('tk-sw-ctx-minibar');
        const swAuto = document.getElementById('tk-sw-ctx-autopopup');
        const rowAuto = document.getElementById('tk-row-ctx-autopopup');
        const hintAuto = document.getElementById('tk-hint-ctx-autopopup');
        const rngThr = document.getElementById('tk-rng-ctx-threshold');
        const valThr = document.getElementById('tk-val-ctx-threshold');
        const valWidth = document.getElementById('tk-val-chat-width');
        const swPnav = document.getElementById('tk-sw-pnav');
        const rowQuota = document.getElementById('tk-row-quota');
        const swQuota = document.getElementById('tk-sw-quota');
        const swHideUpd = document.getElementById('tk-sw-hide-upgrade');
        const btnInfoUpgrade = document.getElementById('update-upgrade-action-btn');
        const swHideLang = document.getElementById('tk-sw-hide-lang');
        const langSwEl = document.getElementById('antigravity-lang-switcher');
        const btnInfoLang = document.getElementById('update-lang-action-btn');
        const swSmart = document.getElementById('tk-sw-smart-search');
        const swGraph = document.getElementById('tk-sw-graph');
        const memBadge = document.getElementById('tk-mem-layers-badge');

        if (swCtx) {
            swCtx.classList.toggle('active', !!cfg.contextEnabled);
            swCtx.setAttribute('aria-checked', String(!!cfg.contextEnabled));
        }
        if (subCtx) subCtx.classList.toggle('disabled', !cfg.contextEnabled);
        if (swMini) {
            swMini.classList.toggle('active', !!cfg.contextShowMiniBar);
            swMini.setAttribute('aria-checked', String(!!cfg.contextShowMiniBar));
        }
        if (swAuto) {
            swAuto.classList.toggle('active', !!cfg.contextAutoPopup);
            swAuto.setAttribute('aria-checked', String(!!cfg.contextAutoPopup));
        }
        if (rowAuto) {
            rowAuto.classList.toggle('agy-row-disabled', !!cfg.contextShowMiniBar);
        }
        if (hintAuto) {
            hintAuto.textContent = cfg.contextShowMiniBar ? tk('ctxAutoDisabledHint') : tk('ctxAutoEnabledHint');
        }
        if (rngThr) rngThr.value = String(cfg.contextThreshold);
        if (valThr) valThr.textContent = cfg.contextThreshold + '%';
        if (swPnav) {
            swPnav.classList.toggle('active', !!cfg.promptNavEnabled);
            swPnav.setAttribute('aria-checked', String(!!cfg.promptNavEnabled));
        }
        if (rowQuota) {
            const agyAvail = window.__agy_quota_available !== false;
            rowQuota.style.display = agyAvail ? '' : 'none';
        }
        if (swQuota) {
            swQuota.classList.toggle('active', cfg.quotaEnabled !== false);
            swQuota.setAttribute('aria-checked', String(cfg.quotaEnabled !== false));
        }
        if (swHideUpd) {
            swHideUpd.classList.toggle('active', cfg.hideUpgradeBanner === true);
            swHideUpd.setAttribute('aria-checked', String(cfg.hideUpgradeBanner === true));
        }
        if (btnInfoUpgrade) {
            btnInfoUpgrade.style.display = cfg.hideUpgradeBanner === true ? '' : 'none';
        }
        const hideLang = cfg.hideLangCapsule === true;
        if (swHideLang) {
            swHideLang.classList.toggle('active', hideLang);
            swHideLang.setAttribute('aria-checked', String(hideLang));
        }
        if (langSwEl) {
            const wasHidden = langSwEl.style.display === 'none';
            langSwEl.style.display = hideLang ? 'none' : '';
            if (wasHidden !== hideLang) {
                if (hideLang && typeof closeLangDropdown === 'function') closeLangDropdown();
                if (typeof syncTopbarPosition === 'function') {
                    requestAnimationFrame(() => syncTopbarPosition());
                }
            }
        }
        if (btnInfoLang) {
            btnInfoLang.style.display = '';
        }
        if (swSmart) {
            swSmart.classList.toggle('active', cfg.smartSearch !== false);
            swSmart.setAttribute('aria-checked', String(cfg.smartSearch !== false));
        }
        if (swGraph) {
            swGraph.classList.toggle('active', cfg.graphEnabled !== false);
            swGraph.setAttribute('aria-checked', String(cfg.graphEnabled !== false));
        }
        if (memBadge) {
            const parts = [cfg.smartSearch !== false ? 'FTS5+' : 'FTS5'];
            if (cfg.graphEnabled !== false) parts.push('Graph');
            if (cfg.vectorEnabled === true && lastVectorStatus && lastVectorStatus.modelReady) {
                parts.push(cfg.embeddingProvider === 'ollama' ? 'Ollama' : (cfg.embeddingProvider === 'gemini' ? 'Gemini' : 'AI'));
            }
            if (cfg.decisionRerankEnabled === true) parts.push('Rerank');
            parts.push('MCP');
            memBadge.textContent = parts.join(' · ');
        }
        renderVectorPanel();
        renderByokPanel();
        let activeWidthText = tk('wDefault');
        document.querySelectorAll('#tk-seg-width .agy-seg-btn').forEach(b => {
            const isAct = b.getAttribute('data-width') === cfg.chatWidth;
            b.classList.toggle('active', isAct);
            if (isAct) activeWidthText = b.textContent || activeWidthText;
        });
        if (valWidth) valWidth.textContent = activeWidthText;
    }
    window.__agy_render_toolkit_controls = renderToolkitControls;

    function applyToolkitUiTranslations() {
        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('agy-brand-title', 'AntiGravity Features');
        if (brandSub) brandSub.textContent = `v${currentLocalVersion} · ${getActiveTabSubtitle()}`;
        setTxt('agy-tab-chat-lbl', tk('tabChat'));
        setTxt('agy-tab-search-lbl', tk('tabSearch'));
        setTxt('agy-tab-ai-lbl', isUiRu() ? 'Модели' : 'Models');
        setTxt('agy-tab-modules-lbl', tk('tabModules'));
        setTxt('agy-tab-updates-lbl', tk('tabInfo'));
        setTxt('tk-lbl-cm-compact', tk('modulesOpenCompact'));
        setTxt('tk-lbl-cm-search', tk('tabSearch'));
        setTxt('tk-sec-mod-list', tk('modulesListTitle'));
        setTxt('tk-sec-mod-apps', cmIdeText('secTitle'));
        setTxt('tk-hint-mod-apps', cmIdeText('secHint'));
        setTxt('tk-cm-star-lbl', cmIdeText('starShort'));
        if (activeTab === 'modules') void refreshModulesPane();
        setTxt('tk-sec-ctx', tk('ctxSection'));
        setTxt('tk-lbl-ctx-minibar', tk('ctxShowMiniBar'));
        setTxt('tk-hint-ctx-minibar', tk('ctxMiniBarHint'));
        setTxt('tk-lbl-ctx-autopopup', tk('ctxAutoPopup'));
        setTxt('tk-lbl-ctx-threshold', tk('ctxThreshold'));
        setTxt('tk-sec-ux', tk('uxSection'));
        setTxt('tk-lbl-chat-width', tk('chatWidth'));
        setTxt('tk-w-default', tk('wDefault'));
        setTxt('tk-w-wide', tk('wWide'));
        setTxt('tk-w-wider', tk('wWider'));
        setTxt('tk-w-full', tk('wFull'));
        setTxt('tk-lbl-pnav', tk('promptNav'));
        setTxt('tk-lbl-quota', tk('quotaToggle'));
        setTxt('tk-search-profile-lbl', tk('searchProfileBar'));
        const searchApplyAllEl = document.getElementById('tk-search-apply-all-btn');
        if (searchApplyAllEl && !searchApplyAllEl.dataset.busy) searchApplyAllEl.textContent = tk('searchApplyAllBtn');
        setTxt('tk-sec-mem', tk('memSection'));
        setTxt('tk-lbl-smart-search', tk('memSmartSearch'));
        setTxt('tk-hint-smart-search', tk('memSmartSearchHint'));
        setTxt('tk-lbl-graph', tk('memGraph'));
        setTxt('tk-hint-graph', tk('memGraphHint'));
        setTxt('tk-lbl-vector', tk('memVector'));
        setTxt('tk-hint-vector', tk('memVectorHint'));
        setTxt('tk-vec-global-note', tk('searchEmbedGlobalNote'));
        setTxt('tk-emb-p-onnx', tk('searchEmbedOnnx'));
        setTxt('tk-emb-p-ollama', tk('searchEmbedOllama'));
        setTxt('tk-emb-p-gemini', tk('searchEmbedGemini'));
        const ollamaEmbInpI18n = document.getElementById('tk-vec-ollama-inp');
        if (ollamaEmbInpI18n) ollamaEmbInpI18n.placeholder = tk('searchOllamaEmbedPh');
        setTxt('tk-vec-gemini-note', tk('searchGeminiEmbedSub'));
        setTxt('tk-vec-m-fast', tk('vecFast'));
        setTxt('tk-vec-m-acc', tk('vecAccurate'));
        setTxt('tk-lbl-search-rerank', tk('searchRerankTitle'));
        setTxt('tk-rerank-engine-lbl', tk('searchRerankEngineLbl'));
        setTxt('tk-rr-e-decision', tk('searchRerankDecision'));
        setTxt('tk-rr-e-ollama', tk('searchRerankOllama'));
        setTxt('tk-rr-e-llm', tk('searchRerankLlm'));
        setTxt('tk-btn-goto-ai', tk('searchRerankSetupBtn'));
        setTxt('tk-sec-byok-restart', tk('byokSection'));
        setTxt('tk-hint-byok-restart', tk('searchRestartHint'));
        setTxt('tk-byok-restart-lbl', tk('btnRestartShort'));
        setTxt('tk-sec-byok', tk('byokSection'));
        setTxt('tk-byok-intro-desc', tk('byokIntroDesc'));
        setTxt('tk-byok-get-key-link', tk('byokGetKeyLink'));
        setTxt('tk-byok-key-lbl', tk('byokKeyLbl'));
        setTxt('tk-byok-name-lbl', tk('byokNameLbl'));
        setTxt('tk-byok-add-btn', tk('byokAddBtn'));
        setTxt('tk-lbl-byok-cap-title', tk('byokDailyCap'));
        setTxt('tk-lbl-byok-rot', tk('byokRotation'));
        setTxt('tk-byok-rot-fail', tk('byokFailover'));
        setTxt('tk-byok-rot-rr', tk('byokRoundRobin'));
        setTxt('tk-lbl-hide-upgrade', tk('hideUpgrade'));
        setTxt('tk-hint-hide-upgrade', tk('hideUpgradeHint'));
        setTxt('tk-lbl-hide-lang', tk('hideLangCapsule'));
        setTxt('tk-hint-hide-lang', tk('hideLangCapsuleHint'));
        setTxt('update-lang-lbl', tk('btnInfoLang'));
        setTxt('tk-lbl-chat-receipt', tk('btnChatReceipt'));
        setTxt('update-guide-lbl', tk('btnGuide'));
        setTxt('update-tour-lbl', tk('btnTour'));
        setTxt('update-tour-badge', tk('btnTourBadge'));
        const helpTipTxt = tk('helpSectionTip');
        wrapper.querySelectorAll('.agy-sec-help-btn').forEach((btn) => {
            btn.title = helpTipTxt;
            btn.setAttribute('aria-label', helpTipTxt);
        });
        setTxt('update-all-releases-btn', tk('btnAllReleases'));
        setTxt('update-upgrade-lbl', tk('btnUpgradePlan'));
        setTxt('update-wrapped-lbl', tk('btnWrapped'));
        const wrappedSubEl = document.getElementById('update-wrapped-sub');
        if (wrappedSubEl && !wrappedSubEl.dataset.errMsg) wrappedSubEl.textContent = tk('btnWrappedSub');
        setTxt('tk-lbl-byok-ex-title', tk('byokExamplesTitle'));
        setTxt('tk-hint-byok-ex-sub', tk('byokExamplesSub'));
        setTxt('tk-byok-ex-1', tk('byokEx1Lbl'));
        setTxt('tk-byok-ex-2', tk('byokEx2Lbl'));
        setTxt('tk-byok-ex-3', tk('byokEx3Lbl'));
        setTxt('tk-byok-ex-4', tk('byokEx4Lbl'));
        document.querySelectorAll('#tk-byok-ex-list .agy-byok-ex-copy').forEach((badge) => {
            if (!badge.closest('.copied')) badge.textContent = tk('searchCopy');
        });
        setTxt('tk-lbl-rerank', tk('byokRerank'));
        setTxt('tk-hint-rerank', tk('byokRerankHint'));
        const byokKeyInpI18n = document.getElementById('tk-byok-key-inp');
        if (byokKeyInpI18n) byokKeyInpI18n.placeholder = tk('byokKeyPh');
        const byokLblInp = document.getElementById('tk-byok-lbl-inp');
        if (byokLblInp) byokLblInp.placeholder = tk('byokLabelPh');
        setTxt('tk-lbl-open-search', tk('searchChatsBtn'));
        setTxt('tk-lbl-export-md', tk('exportChat'));
        if (searchTopbarBtn) searchTopbarBtn.title = `${tk('searchChatsBtn')} (${searchShortcutLabel})`;
        setTxt('update-autoupdate-label', tk('autoUpdate'));
        setTxt('update-autoupdate-hint', tk('autoUpdateHint'));
        setTxt('update-beta-channel-label', betaChText('lbl'));
        setTxt('update-beta-channel-hint', betaChText('hint'));
        setTxt('update-star-lbl', tk('btnStarShort'));
        setTxt('update-support-lbl', tk('btnSupportShort'));
        setTxt('update-feedback-lbl', tk('btnFeedback'));
        setTxt('update-uninstall-lbl', tk('btnUninstall'));
        if (uninstallConfirmBtn && !uninstallConfirmBtn.dataset.cliFallback) uninstallConfirmBtn.textContent = tk('btnConfirmUninstall');
        if (uninstallCancelBtn) uninstallCancelBtn.textContent = tk('btnCancel');
        if (uninstallWarnText) uninstallWarnText.textContent = tk('uninstallWarn');
        renderToolkitControls();
        renderAutoUpdateToggle();
        renderVersionState();
        if (window.__agy_toolkit_api) window.__agy_toolkit_api.refreshI18n();
    }

    // Bind Toolkit tab interactive controls
    const rowCtxEnable = document.getElementById('tk-row-ctx-enable');
    if (rowCtxEnable) {
        rowCtxEnable.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ contextEnabled: !cur.contextEnabled });
            renderToolkitControls();
        });
    }
    const rowCtxMini = document.getElementById('tk-row-ctx-minibar');
    if (rowCtxMini) {
        rowCtxMini.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ contextShowMiniBar: !cur.contextShowMiniBar });
            renderToolkitControls();
            startTopbarTrackingBurst(350);
        });
    }
    const rowCtxAuto = document.getElementById('tk-row-ctx-autopopup');
    if (rowCtxAuto) {
        rowCtxAuto.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            if (cur.contextShowMiniBar) return;
            window.__agy_toolkit_api.saveSettings({ contextAutoPopup: !cur.contextAutoPopup });
            renderToolkitControls();
        });
    }
    const rngThrEl = document.getElementById('tk-rng-ctx-threshold');
    if (rngThrEl) {
        rngThrEl.addEventListener('input', (e) => {
            e.stopPropagation();
            const val = parseInt(rngThrEl.value, 10) || 80;
            const valEl = document.getElementById('tk-val-ctx-threshold');
            if (valEl) valEl.textContent = val + '%';
            if (window.__agy_toolkit_api) window.__agy_toolkit_api.saveSettings({ contextThreshold: val });
        });
    }
    document.querySelectorAll('#tk-seg-width .agy-seg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            window.__agy_toolkit_api.saveSettings({ chatWidth: btn.getAttribute('data-width') });
            renderToolkitControls();
        });
    });
    const rowPnav = document.getElementById('tk-row-pnav');
    if (rowPnav) {
        rowPnav.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ promptNavEnabled: !cur.promptNavEnabled });
            renderToolkitControls();
        });
    }
    const rowQuota = document.getElementById('tk-row-quota');
    if (rowQuota) {
        rowQuota.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ quotaEnabled: cur.quotaEnabled === false });
            renderToolkitControls();
        });
    }
    const rowHideUpgrade = document.getElementById('tk-row-hide-upgrade');
    if (rowHideUpgrade) {
        rowHideUpgrade.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ hideUpgradeBanner: cur.hideUpgradeBanner !== true });
            renderToolkitControls();
        });
    }
    const rowHideLang = document.getElementById('tk-row-hide-lang');
    if (rowHideLang) {
        const toggleHideLang = (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ hideLangCapsule: cur.hideLangCapsule !== true });
            renderToolkitControls();
        };
        rowHideLang.addEventListener('click', toggleHideLang);
        rowHideLang.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleHideLang(e);
            }
        });
    }
    const btnInfoLangAct = document.getElementById('update-lang-action-btn');
    const inlineLangGrid = document.getElementById('agy-inline-lang-grid');
    function renderInlineLangGrid() {
        if (!inlineLangGrid) return;
        const active = getSavedLanguage();
        inlineLangGrid.replaceChildren();
        SUPPORTED_LOCALES.forEach((loc) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'agy-inline-lang-pill' + (loc.code === active ? ' selected' : '');
            const left = document.createElement('span');
            left.textContent = `${loc.short} · ${loc.native}`;
            left.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
            const chk = document.createElement('span');
            chk.textContent = loc.code === active ? '✓' : '';
            b.append(left, chk);
            b.addEventListener('click', (ev) => {
                ev.stopPropagation();
                inlineLangGrid.style.display = 'none';
                if (btnInfoLangAct) btnInfoLangAct.setAttribute('aria-expanded', 'false');
                selectLanguage(loc.code);
            });
            inlineLangGrid.appendChild(b);
        });
    }
    if (btnInfoLangAct) {
        btnInfoLangAct.addEventListener('click', (e) => {
            e.stopPropagation();
            if (inlineLangGrid) {
                const opening = inlineLangGrid.style.display === 'none' || !inlineLangGrid.style.display;
                if (opening) renderInlineLangGrid();
                inlineLangGrid.style.display = opening ? 'grid' : 'none';
                btnInfoLangAct.setAttribute('aria-expanded', String(opening));
                return;
            }
            toggleLangDropdown();
        });
    }
    const btnChatReceipt = document.getElementById('tk-btn-chat-receipt');
    if (btnChatReceipt) {
        btnChatReceipt.addEventListener('click', (e) => {
            e.stopPropagation();
            const activeLang = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en';
            const pathM = (window.location && window.location.pathname || '').match(/\/c\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
            const url = pathM
                ? `http://127.0.0.1:39228/wrapped?lang=${encodeURIComponent(activeLang)}&period=all&scope=chats&chats=${encodeURIComponent(pathM[1].toLowerCase())}&format=square&slide=share`
                : `http://127.0.0.1:39228/wrapped?lang=${encodeURIComponent(activeLang)}&format=square`;
            closePopup();
            openExternalUrl(url);
        });
    }
    async function openGuidePage(sectionHash) {
        const activeLang = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en';
        const sec = (sectionHash && /^(chat|search|ai|info)$/.test(sectionHash)) ? sectionHash : '';
        const localUrl = sec
            ? `http://127.0.0.1:39228/guide?lang=${encodeURIComponent(activeLang)}&tab=toggles#${sec}`
            : `http://127.0.0.1:39228/guide?lang=${encodeURIComponent(activeLang)}`;
        let localReady = false;
        try {
            const r = await fetch('http://127.0.0.1:39228/api/guide/status', { cache: 'no-store' });
            if (r && r.ok) localReady = true;
        } catch {}
        closePopup();
        if (localReady) {
            openExternalUrl(localUrl);
        } else {
            const suffixMap = { ru: 'README_RU.md', uk: 'README_UK.md', 'zh-CN': 'README_ZH_CN.md', 'zh-TW': 'README_ZH_TW.md', es: 'README_ES.md', 'pt-BR': 'README_PT_BR.md', ja: 'README_JA.md', ko: 'README_KO.md', de: 'README_DE.md', fr: 'README_FR.md', tr: 'README_TR.md' };
            const ghDoc = suffixMap[activeLang]
                ? `https://github.com/${AGY_GITHUB_REPO}/blob/main/docs/${suffixMap[activeLang]}`
                : `https://github.com/${AGY_GITHUB_REPO}#readme`;
            openExternalUrl(ghDoc);
        }
    }
    const btnWhatsNew = document.getElementById('update-whatsnew-action-btn');
    if (btnWhatsNew) {
        const lblEl = document.getElementById('update-whatsnew-lbl');
        if (lblEl && window.__agy_toolkit_api && typeof window.__agy_toolkit_api.getWhatsNewLabel === 'function') {
            lblEl.textContent = window.__agy_toolkit_api.getWhatsNewLabel();
        }
        btnWhatsNew.addEventListener('click', (e) => {
            e.stopPropagation();
            closePopup(true);
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openWhatsNew === 'function') {
                window.__agy_toolkit_api.openWhatsNew();
            }
        });
    }
    const btnInfoGuide = document.getElementById('update-guide-action-btn');
    if (btnInfoGuide) {
        btnInfoGuide.addEventListener('click', (e) => {
            e.stopPropagation();
            void openGuidePage();
        });
    }
    wrapper.querySelectorAll('.agy-sec-help-btn').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            void openGuidePage(btn.dataset.guideSection || '');
        });
    });
    const btnAllReleases = document.getElementById('update-all-releases-btn');
    if (btnAllReleases) {
        btnAllReleases.addEventListener('click', (e) => {
            e.stopPropagation();
            openExternalUrl(`https://github.com/${AGY_GITHUB_REPO}/releases`);
        });
    }
    const btnInfoWrappedAct = document.getElementById('update-wrapped-action-btn');
    if (btnInfoWrappedAct) {
        try {
            const mo = new Date().getMonth();
            if (mo === 11 || mo === 0) btnInfoWrappedAct.classList.add('is-seasonal');
        } catch (e) {}
        btnInfoWrappedAct.addEventListener('click', async (e) => {
            e.stopPropagation();
            const subEl = document.getElementById('update-wrapped-sub');
            const nowD = new Date();
            const yr = nowD.getMonth() === 0 ? (nowD.getFullYear() - 1) : nowD.getFullYear();
            const activeLang = typeof getSavedLanguage === 'function' ? getSavedLanguage() : 'en';
            const wrappedUrl = `http://127.0.0.1:39228/wrapped?lang=${encodeURIComponent(activeLang)}&year=${yr}`;
            let ready = false;
            try {
                const pr = await fetch('http://127.0.0.1:39228/api/wrapped/ping', { cache: 'no-store' });
                ready = pr.ok;
            } catch (err) {}
            if (!ready) {
                if (subEl) {
                    subEl.dataset.errMsg = '1';
                    subEl.textContent = tk('searchRestartHint');
                    subEl.classList.add('is-notice');
                    setTimeout(() => {
                        delete subEl.dataset.errMsg;
                        subEl.textContent = tk('btnWrappedSub');
                        subEl.classList.remove('is-notice');
                    }, 5500);
                }
                return;
            }
            try {
                if (typeof window.__antigravity_open_external === 'function') {
                    await window.__antigravity_open_external(wrappedUrl);
                    return;
                }
            } catch (err) {}
            try { window.open(wrappedUrl, '_blank', 'noopener,noreferrer'); } catch (err) {}
        });
    }
    const btnInfoUpgradeAct = document.getElementById('update-upgrade-action-btn');
    if (btnInfoUpgradeAct) {
        btnInfoUpgradeAct.addEventListener('click', (e) => {
            e.stopPropagation();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openUpgradePlan === 'function') {
                window.__agy_toolkit_api.openUpgradePlan();
            }
        });
    }
    const byokExToggle = document.getElementById('tk-byok-ex-toggle');
    const byokExList = document.getElementById('tk-byok-ex-list');
    if (byokExToggle && byokExList) {
        byokExToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = byokExList.style.display === 'none';
            byokExList.style.display = open ? 'flex' : 'none';
            byokExToggle.setAttribute('aria-expanded', String(open));
        });
    }
    document.querySelectorAll('#tk-byok-ex-list .agy-byok-ex-btn').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const idx = btn.getAttribute('data-ex');
            const promptText = tk('byokEx' + idx + 'Prompt');
            if (!promptText) return;
            try {
                await navigator.clipboard.writeText(promptText);
            } catch (err) {
                try {
                    const ta = document.createElement('textarea');
                    ta.value = promptText;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                } catch (e2) {}
            }
            btn.classList.add('copied');
            const badge = btn.querySelector('.agy-byok-ex-copy');
            if (badge) badge.textContent = '✓ ' + tk('copiedShort');
            setTimeout(() => {
                btn.classList.remove('copied');
                if (badge) badge.textContent = tk('searchCopy');
            }, 1600);
        });
    });
    const btnExport = document.getElementById('tk-btn-export-md');
    if (btnExport) {
        btnExport.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const lbl = document.getElementById('tk-lbl-export-md');
            btnExport.disabled = true;
            if (lbl) lbl.textContent = tk('exporting');
            try {
                const res = await window.__agy_toolkit_api.exportChat();
                if (lbl) lbl.textContent = res && res.ok ? ('✓ ' + tk('exported')) : tk('exportEmpty');
            } catch (err) {
                if (lbl) lbl.textContent = tk('exportEmpty');
            } finally {
                btnExport.disabled = false;
                setTimeout(() => { if (lbl) lbl.textContent = tk('exportChat'); }, 2200);
            }
        });
    }

    const rowSmartSearch = document.getElementById('tk-row-smart-search');
    if (rowSmartSearch) {
        rowSmartSearch.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ smartSearch: cur.smartSearch === false });
            renderToolkitControls();
        });
    }
    const rowGraph = document.getElementById('tk-row-graph');
    if (rowGraph) {
        rowGraph.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ graphEnabled: cur.graphEnabled === false });
            renderToolkitControls();
        });
    }
    const searchApplyAllBtn = document.getElementById('tk-search-apply-all-btn');
    if (searchApplyAllBtn) {
        searchApplyAllBtn.addEventListener('click', async (ev) => {
            ev.stopPropagation();
            searchApplyAllBtn.dataset.busy = '1';
            searchApplyAllBtn.disabled = true;
            try {
                const r = await fetch('http://127.0.0.1:39228/api/crossmem/apply-profile-all', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sections: ['search'] }),
                });
                const d = await r.json().catch(() => ({}));
                searchApplyAllBtn.textContent = d?.ok ? tk('searchApplyAllDone') : tk('searchApplyAllErr');
            } catch {
                searchApplyAllBtn.textContent = tk('searchApplyAllErr');
            } finally {
                setTimeout(() => {
                    delete searchApplyAllBtn.dataset.busy;
                    searchApplyAllBtn.disabled = false;
                    searchApplyAllBtn.textContent = tk('searchApplyAllBtn');
                }, 1800);
            }
        });
    }
    const rowVector = document.getElementById('tk-row-vector');
    if (rowVector) {
        rowVector.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            const nextEnabled = cur.vectorEnabled !== true;
            window.__agy_toolkit_api.saveSettings({ vectorEnabled: nextEnabled });
            renderToolkitControls();
            if (nextEnabled) {
                const st = await fetchVectorStatus(true);
                const prov = ['onnx', 'ollama', 'gemini'].includes(cur.embeddingProvider) ? cur.embeddingProvider : 'onnx';
                if (st && (prov !== 'onnx' || (st.runtimeInstalled && st.modelCached)) && !st.busy && Number(st.indexedDocs || 0) < Number(st.totalDocs || 0)) {
                    try {
                        await fetch('http://127.0.0.1:39228/vector-reindex?model=' + encodeURIComponent(cur.vectorModel || 'e5-small') + '&provider=' + encodeURIComponent(prov) + '&ollamaModel=' + encodeURIComponent(cur.ollamaEmbedModel || 'bge-m3') + '&geminiModel=' + encodeURIComponent(cur.geminiEmbedModel || 'gemini-embedding-001'));
                        void fetchVectorStatus(true);
                    } catch (err) {}
                }
            }
        });
    }
    document.querySelectorAll('#tk-seg-embed-prov .agy-seg-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const nextProv = ['onnx', 'ollama', 'gemini'].includes(btn.getAttribute('data-provider')) ? btn.getAttribute('data-provider') : 'onnx';
            window.__agy_toolkit_api.saveSettings({ embeddingProvider: nextProv });
            renderToolkitControls();
            void fetchVectorStatus(true);
        });
    });
    document.querySelectorAll('#tk-vec-ollama-presets [data-ollama-embed]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const m = String(btn.getAttribute('data-ollama-embed') || '').trim();
            if (!m) return;
            const inp = document.getElementById('tk-vec-ollama-inp');
            if (inp) inp.value = m;
            window.__agy_toolkit_api.saveSettings({ ollamaEmbedModel: m });
            renderToolkitControls();
            void fetchVectorStatus(true);
        });
    });
    const ollamaEmbedInp = document.getElementById('tk-vec-ollama-inp');
    if (ollamaEmbedInp) {
        const saveOllamaEmbed = () => {
            if (!window.__agy_toolkit_api) return;
            const v = String(ollamaEmbedInp.value || '').trim();
            if (!v) return;
            window.__agy_toolkit_api.saveSettings({ ollamaEmbedModel: v });
            renderToolkitControls();
            void fetchVectorStatus(true);
        };
        ollamaEmbedInp.addEventListener('click', (e) => e.stopPropagation());
        ollamaEmbedInp.addEventListener('change', saveOllamaEmbed);
        ollamaEmbedInp.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') saveOllamaEmbed();
        });
    }
    document.querySelectorAll('#tk-seg-vec-model .agy-seg-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const nextModel = btn.getAttribute('data-model') === 'gemma-300m' ? 'gemma-300m' : 'e5-small';
            window.__agy_toolkit_api.saveSettings({ vectorModel: nextModel });
            renderToolkitControls();
            void fetchVectorStatus(true);
        });
    });
    const vecInstallBtn = document.getElementById('tk-vec-install-btn');
    if (vecInstallBtn) {
        vecInstallBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            const prov = ['onnx', 'ollama', 'gemini'].includes(cur.embeddingProvider) ? cur.embeddingProvider : 'onnx';
            const model = cur.vectorModel === 'gemma-300m' ? 'gemma-300m' : 'e5-small';
            const ollamaM = String(cur.ollamaEmbedModel || 'bge-m3').trim() || 'bge-m3';
            const geminiM = String(cur.geminiEmbedModel || 'gemini-embedding-001').trim() || 'gemini-embedding-001';
            window.__agy_toolkit_api.saveSettings({ vectorEnabled: true, vectorModel: model, embeddingProvider: prov, ollamaEmbedModel: ollamaM, geminiEmbedModel: geminiM });
            vecInstallBtn.disabled = true;
            try {
                const resp = await fetch('http://127.0.0.1:39228/vector-install?model=' + encodeURIComponent(model) + '&provider=' + encodeURIComponent(prov) + '&ollamaModel=' + encodeURIComponent(ollamaM) + '&geminiModel=' + encodeURIComponent(geminiM), { cache: 'no-store' });
                if (resp.status === 404) {
                    vectorStatusUnavailable = true;
                    renderVectorPanel();
                    return;
                }
                if (resp.ok) {
                    lastVectorStatus = await resp.json();
                    renderVectorPanel();
                    void fetchVectorStatus(true);
                }
            } catch (err) {
                vecInstallBtn.disabled = false;
            }
        });
    }
    const vecSyncBtn = document.getElementById('tk-vec-sync-btn');
    if (vecSyncBtn) {
        vecSyncBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            const prov = ['onnx', 'ollama', 'gemini'].includes(cur.embeddingProvider) ? cur.embeddingProvider : 'onnx';
            const model = cur.vectorModel === 'gemma-300m' ? 'gemma-300m' : 'e5-small';
            const ollamaM = String(cur.ollamaEmbedModel || 'bge-m3').trim() || 'bge-m3';
            const geminiM = String(cur.geminiEmbedModel || 'gemini-embedding-001').trim() || 'gemini-embedding-001';
            vecSyncBtn.disabled = true;
            try {
                await fetch('http://127.0.0.1:39228/vector-reindex?model=' + encodeURIComponent(model) + '&provider=' + encodeURIComponent(prov) + '&ollamaModel=' + encodeURIComponent(ollamaM) + '&geminiModel=' + encodeURIComponent(geminiM), { cache: 'no-store' });
                void fetchVectorStatus(true);
            } catch (err) {
                vecSyncBtn.disabled = false;
            }
        });
    }
    const vecRemoveBtn = document.getElementById('tk-vec-remove-btn');
    if (vecRemoveBtn) {
        vecRemoveBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            vecRemoveBtn.disabled = true;
            try {
                await fetch('http://127.0.0.1:39228/vector-uninstall', { cache: 'no-store' });
                window.__agy_toolkit_api.saveSettings({ vectorEnabled: false });
                lastVectorStatus = null;
                stopVectorPoll();
                renderToolkitControls();
                void fetchVectorStatus(false);
            } catch (err) {
            } finally {
                vecRemoveBtn.disabled = false;
            }
        });
    }
    const btnGotoAi = document.getElementById('tk-btn-goto-ai');
    if (btnGotoAi) {
        btnGotoAi.addEventListener('click', (e) => {
            e.stopPropagation();
            switchTab('ai');
        });
    }
    const rowSearchRerank = document.getElementById('tk-row-search-rerank');
    if (rowSearchRerank) {
        rowSearchRerank.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const cur = window.__agy_toolkit_api.getSettings();
            window.__agy_toolkit_api.saveSettings({ decisionRerankEnabled: cur.decisionRerankEnabled !== true });
            renderToolkitControls();
        });
    }
    document.querySelectorAll('#tk-seg-rerank-engine .agy-seg-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!window.__agy_toolkit_api) return;
            const nextEng = ['decision', 'ollama', 'llm'].includes(btn.getAttribute('data-engine')) ? btn.getAttribute('data-engine') : 'decision';
            window.__agy_toolkit_api.saveSettings({ rerankEngine: nextEng });
            renderToolkitControls();
        });
    });
    const byokRestartBtn = document.getElementById('tk-byok-restart-btn');
    if (byokRestartBtn) {
        byokRestartBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            byokRestartBtn.disabled = true;
            const lbl = document.getElementById('tk-byok-restart-lbl');
            if (lbl) lbl.textContent = '…';
            try { await fetch('http://127.0.0.1:39228/restart'); } catch (err) {}
        });
    }
    const byokGetKeyLink = document.getElementById('tk-byok-get-key-link');
    if (byokGetKeyLink) {
        byokGetKeyLink.addEventListener('click', (e) => {
            e.stopPropagation();
            openExternalUrl('https://aistudio.google.com/apikey');
        });
    }
    const byokAddMoreBtn = document.getElementById('tk-byok-add-more-btn');
    if (byokAddMoreBtn) {
        byokAddMoreBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            byokShowAddForm = !byokShowAddForm;
            setByokMsg('', '');
            renderByokPanel();
        });
    }
    const byokKeyInp = document.getElementById('tk-byok-key-inp');
    const byokLblInpEl = document.getElementById('tk-byok-lbl-inp');
    const byokAddBtn = document.getElementById('tk-byok-add-btn');
    const submitNewByokKey = async () => {
        if (!byokKeyInp || !byokAddBtn) return;
        const rawKey = byokKeyInp.value.trim();
        const rawLbl = byokLblInpEl ? byokLblInpEl.value.trim() : '';
        if (!rawKey) return;
        byokAddBtn.disabled = true;
        byokAddBtn.textContent = tk('byokVerifying');
        setByokMsg('', '');
        try {
            const resp = await fetch('http://127.0.0.1:39228/byok-keys', {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'add', apiKey: rawKey, label: rawLbl })
            });
            const data = await resp.json();
            if (resp.ok && data && data.ok) {
                byokKeyInp.value = '';
                if (byokLblInpEl) byokLblInpEl.value = '';
                byokShowAddForm = false;
                if (data.status) {
                    lastByokStatus = {
                        ...data.status,
                        crossmemUsage: lastByokStatus?.crossmemUsage,
                        providerSettings: lastByokStatus?.providerSettings,
                    };
                }
                setByokMsg('', '');
                renderToolkitControls();
                void fetchByokStatus();
            } else {
                setByokMsg((data && data.error) || 'Verification failed', 'err');
            }
        } catch (err) {
            setByokMsg(tk('searchRestartHint'), 'err');
        } finally {
            byokAddBtn.disabled = false;
            byokAddBtn.textContent = tk('byokAddBtn');
        }
    };
    [byokKeyInp, byokLblInpEl].forEach((inp) => {
        if (!inp) return;
        inp.addEventListener('click', (e) => e.stopPropagation());
        inp.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
                e.preventDefault();
                void submitNewByokKey();
            }
        });
    });
    if (byokAddBtn) {
        byokAddBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            void submitNewByokKey();
        });
    }
    document.querySelectorAll('#tk-seg-byok-rot .agy-seg-btn').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const rot = btn.getAttribute('data-rot') === 'round-robin' ? 'round-robin' : 'failover';
            try {
                const r = await fetch('http://127.0.0.1:39228/byok-keys', {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ action: 'config', rotationMode: rot })
                });
                if (r.ok) {
                    const j = await r.json();
                    if (j && j.status) lastByokStatus = j.status;
                    renderByokPanel();
                }
            } catch (err) {}
        });
    });
    document.querySelectorAll('#tk-seg-byok-cap .agy-seg-btn').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const cap = parseInt(btn.getAttribute('data-cap'), 10) || 9500;
            try {
                const r = await fetch('http://127.0.0.1:39228/byok-keys', {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ action: 'config', softRpdLimit: cap })
                });
                if (r.ok) {
                    const j = await r.json();
                    if (j && j.status) lastByokStatus = j.status;
                    renderByokPanel();
                }
            } catch (err) {}
        });
    });
    const btnOpenSearch = document.getElementById('tk-btn-open-search');
    if (btnOpenSearch) {
        btnOpenSearch.addEventListener('click', (e) => {
            e.stopPropagation();
            closeLangDropdown();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openChatSearch === 'function') {
                window.__agy_toolkit_api.openChatSearch();
            }
        });
    }
    if (searchTopbarBtn) {
        searchTopbarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeLangDropdown();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openChatSearch === 'function') {
                window.__agy_toolkit_api.openChatSearch();
            }
        });
    }

    if (bmTopbarBtn) {
        bmTopbarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeLangDropdown();
            closePopup();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.toggleBookmarksPopover === 'function') {
                window.__agy_toolkit_api.toggleBookmarksPopover(bmTopbarBtn);
            }
        });
    }

    if (ctxMiniBar) {
        ctxMiniBar.addEventListener('click', (e) => {
            e.stopPropagation();
            closeLangDropdown();
            closePopup();
            if (window.__agy_toolkit_api) window.__agy_toolkit_api.openContextPopover(ctxMiniBar);
        });
    }

    function renderAutoUpdateToggle() {
        if (autoUpdateSwitch) {
            autoUpdateSwitch.classList.toggle('active', !!autoUpdateEnabled);
            autoUpdateSwitch.setAttribute('aria-checked', String(!!autoUpdateEnabled));
        }
        if (betaChannelSwitch) {
            const isBeta = updateChannel === 'beta';
            betaChannelSwitch.classList.toggle('active', isBeta);
            betaChannelSwitch.setAttribute('aria-checked', String(isBeta));
        }
    }

    function resetUninstallConfirmUI() {
        if (!uninstallTriggerBtn || !uninstallConfirmBox) return;
        uninstallConfirmBox.style.display = 'none';
        uninstallTriggerBtn.style.display = '';
        if (uninstallConfirmBtn) {
            uninstallConfirmBtn.disabled = false;
            uninstallConfirmBtn.innerText = tk('btnConfirmUninstall');
            delete uninstallConfirmBtn.dataset.cliFallback;
        }
        if (uninstallWarnText) uninstallWarnText.textContent = tk('uninstallWarn');
    }

    function broadcastLanguageToSubframes(lang) {
        try {
            document.querySelectorAll('iframe').forEach(frame => {
                try {
                    if (frame.contentWindow) {
                        frame.contentWindow.postMessage({ type: 'ANTIGRAVITY_LANG_SYNC', lang }, '*');
                    }
                } catch (e) {}
            });
        } catch (e) {}
    }

    if (!window.__antigravity_top_lang_responder_bound) {
        window.__antigravity_top_lang_responder_bound = true;
        window.addEventListener('message', (ev) => {
            try {
                if (ev && ev.data && ev.data.type === 'ANTIGRAVITY_LANG_QUERY' && ev.source && typeof ev.source.postMessage === 'function') {
                    ev.source.postMessage({ type: 'ANTIGRAVITY_LANG_SYNC', lang: getSavedLanguage() }, '*');
                }
            } catch (e) {}
        });
    }

    function renderLangPillAndMenu() {
        const active = getSavedLanguage();
        const prefNonEn = getPreferredNonEnLanguage();

        if (!prefNonEn) {
            // English OS user who never picked another language: clean [ 🌐 EN ▾ ]
            btnEn.style.display = 'inline-flex';
            btnEn.innerHTML = '<span>🌐 EN</span>';
            btnEn.classList.add('active');
            btnAlt.style.display = 'none';
        } else {
            const altMeta = getLocaleMeta(prefNonEn);
            btnEn.style.display = 'inline-flex';
            btnEn.innerHTML = '<span>EN</span>';
            btnAlt.style.display = 'inline-flex';
            btnAltLabel.textContent = altMeta.short;
            btnEn.classList.toggle('active', active === 'en');
            btnAlt.classList.toggle('active', active !== 'en');
        }

        const infoLangBadge = document.getElementById('update-lang-cur-badge');
        if (infoLangBadge) {
            infoLangBadge.textContent = `${getLocaleMeta(active).short} ▾`;
        }

        // Populate 12-language dropdown
        langDropdown.innerHTML = `<div class="agy-lang-drop-title">${tk('langMenuTitle')}</div>`;
        SUPPORTED_LOCALES.forEach((loc) => {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'agy-lang-option' + (loc.code === active ? ' selected' : '');
            const isOs = (loc.code === DETECTED_OS_LOCALE && loc.code !== 'en');
            opt.innerHTML = `
                <span class="agy-lang-opt-left">
                    <span class="agy-lang-code-tag">${loc.short}</span>
                    <span>${loc.native}</span>
                    ${isOs ? `<span class="agy-lang-os-badge">${tk('langAutoOs')}</span>` : ''}
                </span>
                <span class="agy-lang-check">${loc.code === active ? '✓' : ''}</span>
            `;
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                closeLangDropdown();
                selectLanguage(loc.code);
            });
            langDropdown.appendChild(opt);
        });
    }

    function closeLangDropdown() {
        langDropdown.classList.remove('open');
        langDropdown.style.display = 'none';
        if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.closeLangPopover === 'function') {
            try { window.__agy_toolkit_api.closeLangPopover(); } catch (e) {}
        }
        if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', 'false');
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    }

    function toggleLangDropdown() {
        // Primary path: render inside #agy-ctx-popover (proven 100% visible across Windows/macOS WebContentsView setups!)
        const swEl = document.getElementById('antigravity-lang-switcher');
        const verEl = document.getElementById('antigravity-version-btn');
        const anchorEl = (swEl && swEl.getBoundingClientRect().width > 0) ? swEl : verEl;
        if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.openLangPopover === 'function') {
            closePopup(true);
            langDropdown.classList.remove('open');
            langDropdown.style.display = 'none';
            const opened = window.__agy_toolkit_api.openLangPopover(anchorEl, {
                locales: SUPPORTED_LOCALES,
                active: getSavedLanguage(),
                detectedOs: DETECTED_OS_LOCALE,
                title: tk('langMenuTitle'),
                autoOsLabel: tk('langAutoOs'),
                onSelect: (code) => {
                    if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', 'false');
                    selectLanguage(code);
                }
            });
            langOpenedAt = Date.now();
            if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', opened ? 'true' : 'false');
            return;
        }

        // Secondary fallback if toolkit popover API isn't initialized yet
        if (langDropdown.classList.contains('open')) {
            closeLangDropdown();
            return;
        }
        closePopup(true);
        try { document.body.appendChild(langDropdown); } catch (e) {}
        renderLangPillAndMenu();
        const swBox = swEl ? swEl.getBoundingClientRect() : null;
        const verBox = verEl ? verEl.getBoundingClientRect() : null;
        const anchorBox = (swBox && swBox.width > 0 && swBox.height > 0)
            ? swBox
            : ((verBox && verBox.width > 0 && verBox.height > 0) ? verBox : { bottom: 38, right: window.innerWidth - 16 });
        const dropW = 228;
        const anchorTop = (anchorBox && anchorBox.bottom > 4) ? Math.round(anchorBox.bottom + 6) : 40;
        const anchorRight = (anchorBox && anchorBox.right > 40) ? anchorBox.right : (window.innerWidth - 16);
        const leftPx = Math.max(10, Math.min(window.innerWidth - dropW - 10, Math.round(anchorRight - dropW)));
        const topPx = Math.max(8, Math.min(Math.max(8, window.innerHeight - 160), anchorTop));
        langDropdown.style.position = 'fixed';
        langDropdown.style.top = topPx + 'px';
        langDropdown.style.left = leftPx + 'px';
        langDropdown.style.right = 'auto';
        langDropdown.style.bottom = 'auto';
        langDropdown.style.margin = '0';
        langDropdown.style.width = dropW + 'px';
        langDropdown.style.zIndex = '2147483646';
        langDropdown.style.display = 'flex';
        langDropdown.style.visibility = 'visible';
        langDropdown.style.opacity = '1';
        langDropdown.classList.add('open');
        langOpenedAt = Date.now();
        if (btnLangMenu) btnLangMenu.setAttribute('aria-expanded', 'true');
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
    }

    let hasManualLangSelectionInSession = false;
    let serverLangHydrated = false;

    function applyHydratedLangIfIdle(uiLang, preferredLocale) {
        if (hasManualLangSelectionInSession) return;
        if (preferredLocale && preferredLocale !== 'en' && SUPPORTED_LOCALE_CODES.has(preferredLocale)) {
            try {
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('antigravity_preferred_locale')) {
                    localStorage.setItem('antigravity_preferred_locale', preferredLocale);
                }
                if (typeof writeAgyCookie === 'function') writeAgyCookie('agy_pref_locale', preferredLocale);
            } catch (e) {}
        }
        if (uiLang && SUPPORTED_LOCALE_CODES.has(uiLang) && uiLang !== getSavedLanguage()) {
            void selectLanguage(uiLang, { fromServerHydration: true });
        } else {
            renderLangPillAndMenu();
        }
    }
    window.__agy_apply_hydrated_lang = applyHydratedLangIfIdle;

    async function selectLanguage(nextLang, opts) {
        const prevLang = getSavedLanguage();
        if (!(opts && opts.fromServerHydration)) hasManualLangSelectionInSession = true;
        const target = setSavedLanguage(nextLang, {
            skipServerSync: !!(opts && opts.fromServerHydration),
            skipNativeSync: !!(opts && opts.fromServerHydration)
        });
        regexTranslationCache.clear();
        renderLangPillAndMenu();
        applyToolkitUiTranslations();

        if (target === 'en') {
            stopObserving();
            restoreOriginalTree();
            broadcastLanguageToSubframes('en');
            startTopbarTrackingBurst(350);
            return;
        }

        // Always restore clean English first when switching between non-EN locales
        if (prevLang !== 'en' && prevLang !== target) {
            stopObserving();
            restoreOriginalTree();
        }

        if (target !== 'ru') {
            const loaded = await ensureLocaleLoaded(target, (code) => {
                if (getSavedLanguage() === code) {
                    restoreOriginalTree();
                    startObserving();
                    translateTree(document.body);
                }
            });
            if (loaded && getSavedLanguage() === target) {
                startObserving();
                translateTree(document.body);
            }
        } else {
            startObserving();
            translateTree(document.body);
        }
        broadcastLanguageToSubframes(target);
        startTopbarTrackingBurst(350);
    }

    btnEn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!getPreferredNonEnLanguage()) {
            toggleLangDropdown();
        } else {
            closeLangDropdown();
            selectLanguage('en');
        }
    });
    btnAlt.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
    });
    btnAlt.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const pref = getPreferredNonEnLanguage();
        if (!pref) {
            toggleLangDropdown();
            return;
        }
        // If user clicks the already-active non-EN pill (e.g. RU while RU is active), open 12-language list instead of no-op
        if (getSavedLanguage() === pref) {
            toggleLangDropdown();
            return;
        }
        closeLangDropdown();
        selectLanguage(pref);
    });
    btnLangMenu.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
    });
    btnLangMenu.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleLangDropdown();
    });
    btnLangMenu.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            toggleLangDropdown();
        }
    });
    langDropdown.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
    });
    langDropdown.addEventListener('wheel', (e) => {
        e.stopPropagation();
    }, { passive: true });

    // Topbar alignment & collision prevention (Windows + macOS)
    let topbarSyncRaf = 0;
    let topbarBurstUntil = 0;
    let topbarBurstRaf = 0;

    function runTopbarBurstFrame() {
        topbarBurstRaf = 0;
        syncTopbarPosition();
        if (performance.now() < topbarBurstUntil && document.body.contains(wrapper)) {
            topbarBurstRaf = requestAnimationFrame(runTopbarBurstFrame);
        }
    }
    function startTopbarTrackingBurst(durationMs = 650) {
        const until = performance.now() + durationMs;
        if (until > topbarBurstUntil) topbarBurstUntil = until;
        if (!topbarBurstRaf) topbarBurstRaf = requestAnimationFrame(runTopbarBurstFrame);
    }
    function scheduleTopbarSync() {
        startTopbarTrackingBurst(650);
        if (topbarSyncRaf) return;
        topbarSyncRaf = requestAnimationFrame(() => {
            topbarSyncRaf = 0;
            syncTopbarPosition();
        });
    }
    window.__agy_sync_topbar = scheduleTopbarSync;

    const topbarMountedAt = performance.now();
    let topbarReadyRevealed = false;
    let topbarBootMo = null;
    function revealTopbarOnce() {
        if (topbarReadyRevealed) return;
        topbarReadyRevealed = true;
        wrapper.classList.add('agy-topbar-ready');
        if (topbarBootMo) {
            try { topbarBootMo.disconnect(); } catch (e) {}
            topbarBootMo = null;
        }
    }
    if (typeof MutationObserver !== 'undefined' && document.body) {
        topbarBootMo = new MutationObserver(() => {
            if (topbarReadyRevealed) {
                try { topbarBootMo.disconnect(); } catch (e) {}
                topbarBootMo = null;
                return;
            }
            if (document.querySelector('div.absolute.right-0.z-50')) {
                scheduleTopbarSync();
            }
        });
        try { topbarBootMo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    }
    const topbarBootRevealTimer = setTimeout(() => {
        if (!topbarReadyRevealed) {
            syncTopbarPosition();
            revealTopbarOnce();
        }
    }, 1150);

    let observedTitlebar = null;
    let observedCorner = null;
    let observedChatRight = null;
    let observedAuxParent = null;
    let observedCornerMo = null;
    let observedTitlebarMo = null;
    let observedToolbarMo = null;
    let observedAuxMo = null;

    const localTopbarRo = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(scheduleTopbarSync) : null;
    const localCornerMo = (typeof MutationObserver !== 'undefined') ? new MutationObserver(scheduleTopbarSync) : null;

    function attachTopbarObservers() {
        try {
            const corner = document.querySelector('div.absolute.right-0.z-50');
            const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
            const titlebar = toolbar ? toolbar.closest('[class*="titlebar"]') : document.querySelector('[class*="titlebar"]');
            const auxParent = document.querySelector('.agy-aux-tab')?.closest('.agy-layout-vars') || null;
            if (localTopbarRo) {
                if (titlebar && titlebar !== observedTitlebar) { if (observedTitlebar) localTopbarRo.unobserve(observedTitlebar); localTopbarRo.observe(titlebar); observedTitlebar = titlebar; }
                if (corner && corner !== observedCorner) { if (observedCorner) localTopbarRo.unobserve(observedCorner); localTopbarRo.observe(corner); observedCorner = corner; }
                if (toolbar && toolbar !== observedChatRight) { if (observedChatRight) localTopbarRo.unobserve(observedChatRight); localTopbarRo.observe(toolbar); observedChatRight = toolbar; }
                if (auxParent && auxParent !== observedAuxParent) { if (observedAuxParent) localTopbarRo.unobserve(observedAuxParent); localTopbarRo.observe(auxParent); observedAuxParent = auxParent; }
            }
            if (localCornerMo) {
                if (corner && corner !== observedCornerMo) { localCornerMo.observe(corner, { childList: true, subtree: true }); observedCornerMo = corner; }
                if (titlebar && titlebar !== observedTitlebarMo) { localCornerMo.observe(titlebar, { childList: true, subtree: true }); observedTitlebarMo = titlebar; }
                if (toolbar && toolbar !== observedToolbarMo) { localCornerMo.observe(toolbar, { childList: true, subtree: true }); observedToolbarMo = toolbar; }
                if (auxParent && auxParent !== observedAuxMo) { localCornerMo.observe(auxParent, { childList: true, subtree: true }); observedAuxMo = auxParent; }
            }
        } catch (e) {}
    }

    function syncTopbarPosition() {
        try {
            if (!document.body.contains(wrapper)) return;
            attachTopbarObservers();
            const w = window.innerWidth;
            if (!w) return;

            const corner = document.querySelector('div.absolute.right-0.z-50');
            const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
            const toolbarInner = toolbar
                ? (Array.from(toolbar.children).find(el => el.tagName !== 'STYLE' && el.tagName !== 'SCRIPT' && el.getAttribute('aria-hidden') !== 'true') || toolbar)
                : null;
            const auxParent = document.querySelector('.agy-aux-tab')?.closest('.agy-layout-vars') || null;
            const wrapWidth = wrapper.getBoundingClientRect().width || 110;

            const isOverlayOrPopup = (el) => {
                if (!el || el.nodeType !== 1) return true;
                if (el.tagName === 'STYLE' || el.tagName === 'SCRIPT') return true;
                if (el.getAttribute('aria-hidden') === 'true') return true;
                if (el.hasAttribute('data-base-ui-portal') || el.hasAttribute('data-base-ui-backdrop') || el.hasAttribute('data-floating-ui-portal')) return true;
                const role = el.getAttribute('role') || '';
                if (role === 'menu' || role === 'dialog' || role === 'listbox' || role === 'tooltip' || role === 'presentation') return true;
                if (typeof el.closest === 'function' && el.closest('[role="menu"], [role="dialog"], [role="listbox"], [role="tooltip"], [data-base-ui-portal], [data-base-ui-backdrop]')) return true;
                const cs = window.getComputedStyle(el);
                if (cs.position === 'fixed' || cs.position === 'absolute') return true;
                return false;
            };

            const cornerItems = corner
                ? Array.from(corner.querySelectorAll('button, [role="button"], [data-testid="app-update-button"]')).filter(b => {
                    if (isOverlayOrPopup(b)) return false;
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64;
                })
                : [];
            const cornerIconBtns = corner
                ? Array.from(corner.querySelectorAll('button')).filter(b => {
                    if (isOverlayOrPopup(b)) return false;
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64;
                })
                : [];
            const cornerRect = corner ? corner.getBoundingClientRect() : null;

            const tbChildren = toolbarInner
                ? Array.from(toolbarInner.children).filter(el => {
                    if (isOverlayOrPopup(el)) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64 && r.width < 360;
                })
                : [];
            const tbRects = tbChildren.map(el => el.getBoundingClientRect());
            const tbIconBtns = toolbarInner
                ? Array.from(toolbarInner.querySelectorAll('button')).filter(b => {
                    if (isOverlayOrPopup(b)) return false;
                    const r = b.getBoundingClientRect();
                    return r.width > 0 && r.height > 0 && r.height < 64;
                })
                : [];
            let firstTbLeft = null;
            let lastTbRight = null;
            for (const r of tbRects) {
                if (firstTbLeft === null || r.left < firstTbLeft) firstTbLeft = r.left;
                if (lastTbRight === null || r.right > lastTbRight) lastTbRight = r.right;
            }
            const steadyTbVertRect = tbIconBtns.length
                ? tbIconBtns[0].getBoundingClientRect()
                : (tbRects.length ? tbRects[0] : null);

            let auxContentRightX = 0;
            if (auxParent) {
                const auxItems = Array.from(auxParent.querySelectorAll('.agy-aux-tab, button, [role="button"]'));
                for (const item of auxItems) {
                    const r = item.getBoundingClientRect();
                    if (r.width > 0 && r.left < w && r.right > 0 && r.right > auxContentRightX) {
                        auxContentRightX = r.right;
                    }
                }
            }

            let targetRight = null;
            let refRect = null;
            let usedToolbarSlot = false;
            let computedTop = null;

            const cornerSlotRight = cornerRect && cornerRect.width > 0 && cornerRect.left > w * 0.5
                ? Math.max(40, Math.round(w - cornerRect.left + 6))
                : null;
            const cornerSlotLeftX = cornerSlotRight !== null ? (w - cornerSlotRight - wrapWidth) : 0;

            const isBootHydrating = !topbarReadyRevealed && (performance.now() - topbarMountedAt) < 1100;
            const canUseCornerSlot =
                cornerSlotRight !== null &&
                cornerItems.length > 1 &&
                (lastTbRight === null || lastTbRight <= cornerSlotLeftX - 8) &&
                (auxContentRightX <= cornerSlotLeftX - 8);

            if (canUseCornerSlot) {
                targetRight = cornerSlotRight;
                refRect = cornerIconBtns.length ? cornerIconBtns[0].getBoundingClientRect() : cornerItems[0].getBoundingClientRect();
            } else if (isBootHydrating) {
                // Prevent startup jump down to the lower toolbar row while the top-right `⋮` corner is still hydrating!
                if (cornerSlotRight !== null) {
                    targetRight = cornerSlotRight;
                    refRect = cornerIconBtns.length
                        ? cornerIconBtns[0].getBoundingClientRect()
                        : (cornerItems.length ? cornerItems[0].getBoundingClientRect() : cornerRect);
                } else {
                    targetRight = 210;
                    computedTop = 6;
                }
            } else if (firstTbLeft !== null && firstTbLeft > 120) {
                targetRight = Math.max(44, Math.round(w - firstTbLeft + 6));
                refRect = steadyTbVertRect;
                usedToolbarSlot = true;
            } else if (cornerSlotRight !== null) {
                targetRight = cornerSlotRight;
                refRect = cornerIconBtns.length
                    ? cornerIconBtns[0].getBoundingClientRect()
                    : (cornerItems.length ? cornerItems[0].getBoundingClientRect() : cornerRect);
            }

            if (window.__antigravity_padded_toolbar && window.__antigravity_padded_toolbar !== toolbar) {
                try { window.__antigravity_padded_toolbar.style.paddingLeft = ''; } catch (e) {}
                window.__antigravity_padded_toolbar = null;
            }
            if (toolbar) {
                const desiredPad = usedToolbarSlot ? (Math.ceil(wrapWidth) + 10) + 'px' : '';
                if (toolbar.style.paddingLeft !== desiredPad) toolbar.style.paddingLeft = desiredPad;
                window.__antigravity_padded_toolbar = usedToolbarSlot ? toolbar : null;
            }

            if (refRect && refRect.height > 0) {
                const btnCenterY = refRect.top + refRect.height / 2;
                const wrapRect = wrapper.getBoundingClientRect();
                if (wrapRect.height > 0) computedTop = Math.round(btnCenterY - wrapRect.height / 2);
            }

            const appUpdateBtn = document.querySelector('[data-testid="app-update-button"]');
            if (appUpdateBtn && targetRight !== null) {
                const uRect = appUpdateBtn.getBoundingClientRect();
                const effTopCheck = computedTop !== null ? computedTop : (wrapper.getBoundingClientRect().top || 6);
                if (uRect.width > 0 && uRect.height > 0 && Math.abs((uRect.top + uRect.height / 2) - (effTopCheck + 14)) < 20) {
                    const candRightX = w - targetRight;
                    const candLeftX = candRightX - wrapWidth;
                    if (candLeftX < uRect.right + 6 && candRightX > uRect.left - 6) {
                        targetRight = Math.max(targetRight, Math.round(w - uRect.left + 6));
                    }
                }
            }

            const isWinPlatform = typeof navigator !== 'undefined' && /Win/i.test(navigator.platform || navigator.userAgent || '');
            if (targetRight !== null) {
                const effectiveTop = computedTop !== null ? computedTop : (wrapper.getBoundingClientRect().top || 6);
                if (isWinPlatform && effectiveTop < 32 && targetRight < 160) targetRight = 160;
                wrapper.style.right = targetRight + 'px';
            }
            if (computedTop !== null) {
                wrapper.style.top = computedTop + 'px';
            } else if (targetRight === null) {
                const titleMenu = document.querySelector('[data-testid="title-menu-bar"]');
                const tmBottom = titleMenu ? titleMenu.getBoundingClientRect().bottom : 0;
                const tbTop = toolbar ? toolbar.getBoundingClientRect().top : 0;
                const row2Top = tmBottom > 0 ? Math.round(tmBottom + 6) : (tbTop >= 32 ? Math.round(tbTop - 14) : (isWinPlatform ? 41 : 6));
                wrapper.style.top = row2Top + 'px';
                wrapper.style.right = '16px';
            }
            if (!topbarReadyRevealed && (canUseCornerSlot || !isBootHydrating)) {
                revealTopbarOnce();
            }
        } catch (e) {}
    }

    const positionMainPopupDirectly = () => {
        if (!popupCard) return;
        const anchorEl = (versionBtn && versionBtn.getBoundingClientRect().width > 0) ? versionBtn : wrapper;
        const aRect = anchorEl.getBoundingClientRect();
        const popW = popupCard.offsetWidth || 372;
        const idealRight = Math.round(window.innerWidth - aRect.right);
        const maxRight = Math.max(10, window.innerWidth - popW - 10);
        const right = Math.max(10, Math.min(idealRight, maxRight));
        const top = Math.max(8, Math.round(aRect.bottom + 6));
        popupCard.style.top = top + 'px';
        popupCard.style.left = 'auto';
        popupCard.style.right = right + 'px';
    };

    const setPopupPinned = (pinned, opts) => {
        wrapper.classList.toggle('show-popup', !!pinned);
        if (popupBackdrop) popupBackdrop.classList.toggle('active', !!pinned);
        if (pinned) {
            closeLangDropdown();
            if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.closePopovers === 'function') {
                window.__agy_toolkit_api.closePopovers();
            }
            positionMainPopupDirectly();
            renderToolkitControls();
            applyToolkitUiTranslations();
            void fetchVectorStatus(true);
            void fetchByokStatus();
        } else {
            stopVectorPoll();
            // Auto-collapse EMPTY add-connection forms when closing (i); keep draft open if user started typing!
            try {
                const acb = document.getElementById('tk-add-conn-body');
                if (acb && acb.dataset.addProto) {
                    const hasFieldDraft = Array.from(acb.querySelectorAll('[data-draft-field="1"]')).some((el) => String(el.value || '').trim().length > 0);
                    const urlEl = acb.querySelector('[data-default-url]');
                    const hasUrlDraft = Boolean(urlEl && String(urlEl.value || '').trim() && String(urlEl.value || '').trim() !== String(urlEl.dataset.defaultUrl || ''));
                    if (!hasFieldDraft && !hasUrlDraft) { acb.dataset.addProto = ''; acb.dataset.sig = ''; }
                }
                if (byokShowAddForm) {
                    const gk = document.getElementById('tk-byok-key-inp');
                    const gl = document.getElementById('tk-byok-lbl-inp');
                    if (!(gk && gk.value.trim()) && !(gl && gl.value.trim())) {
                        byokShowAddForm = false;
                        setByokMsg('', '');
                        if (acb) acb.dataset.sig = '';
                    }
                }
            } catch (e) {}
        }
        if (!(opts && opts.skipPortalSync) && typeof window.__agy_sync_portal_overlay === 'function') {
            window.__agy_sync_portal_overlay();
        }
    };
    const closePopup = (skipPortalSync) => {
        setPopupPinned(false, skipPortalSync ? { skipPortalSync: true } : undefined);
        resetUninstallConfirmUI();
    };
    window.__agy_open_ai_models_tab = () => {
        setPopupPinned(true);
        switchTab('ai');
        void fetchByokStatus();
    };
    // ===== Manual 6-Step Spotlight UI Tour (strictly user-triggered via (i) -> Info) =====
    let tourActive = false;
    let tourStepIdx = 0;
    let tourRaf1 = 0;
    let tourRaf2 = 0;
    let tourBackdropEl = null;
    let tourRingEl = null;
    let tourCardEl = null;
    let tourSupportsPopover = false;

    const isElVisibleRect = (el) => {
        if (!el || !el.isConnected) return null;
        try {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return null;
            const r = el.getBoundingClientRect();
            if (!r || r.width < 4 || r.height < 4) return null;
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        } catch (e) {
            return null;
        }
    };

    const unionRects = (list) => {
        let minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
        for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (!r) continue;
            if (r.left < minL) minL = r.left;
            if (r.top < minT) minT = r.top;
            if (r.right > maxR) maxR = r.right;
            if (r.bottom > maxB) maxB = r.bottom;
        }
        if (!isFinite(minL)) return null;
        return { left: minL, top: minT, right: maxR, bottom: maxB, width: maxR - minL, height: maxB - minT };
    };

    const clampRectToPopup = (innerRect) => {
        const pr = isElVisibleRect(popupCard);
        if (!innerRect || !pr) return innerRect || pr;
        const left = Math.max(innerRect.left, pr.left + 6);
        const top = Math.max(innerRect.top, pr.top + 6);
        const right = Math.min(innerRect.right, pr.right - 6);
        const bottom = Math.min(innerRect.bottom, pr.bottom - 6);
        if (right - left < 24 || bottom - top < 24) return pr;
        return { left, top, right, bottom, width: right - left, height: bottom - top };
    };

    const TOUR_STEPS = [
        {
            id: 'lang',
            titleKey: 'tourS1Title',
            descKey: 'tourS1Desc',
            prepare() {
                const sw = document.getElementById('antigravity-lang-switcher');
                if (isElVisibleRect(sw)) {
                    setPopupPinned(false);
                } else {
                    if (!wrapper.classList.contains('show-popup')) setPopupPinned(true);
                    switchTab('updates');
                    const infoLang = document.getElementById('update-lang-action-btn');
                    if (infoLang) {
                        try { infoLang.scrollIntoView({ block: 'nearest', behavior: 'instant' }); } catch (e) {}
                    }
                }
            },
            getTarget() {
                const sw = document.getElementById('antigravity-lang-switcher');
                const swr = isElVisibleRect(sw);
                if (swr) return { rect: swr, radius: 9999, pad: 4, prefer: 'bottom' };
                const infoLang = document.getElementById('update-lang-action-btn');
                const lr = clampRectToPopup(isElVisibleRect(infoLang));
                return { rect: lr || isElVisibleRect(versionBtn), radius: 10, pad: 4, prefer: 'left' };
            }
        },
        {
            id: 'topbar',
            titleKey: 'tourS2Title',
            descKey: 'tourS2Desc',
            prepare() {
                setPopupPinned(false);
            },
            getTarget() {
                const chrBtn = document.getElementById('agy-chronicle-topbar-btn');
                const quotaEl = document.getElementById('agy-model-quota-wrap');
                const rects = [searchTopbarBtn, chrBtn, bmTopbarBtn, ctxMiniBar, quotaEl, versionBtn].map(isElVisibleRect).filter(Boolean);
                const u = unionRects(rects) || isElVisibleRect(versionBtn);
                return { rect: u, radius: 10, pad: 4, prefer: 'bottom' };
            }
        },
        {
            id: 'chat',
            titleKey: 'tourS3Title',
            descKey: 'tourS3Desc',
            prepare() {
                if (!wrapper.classList.contains('show-popup')) setPopupPinned(true);
                switchTab('chat');
                if (popupCard) popupCard.scrollTop = 0;
            },
            getTarget() {
                const pr = isElVisibleRect(popupCard);
                const tr = isElVisibleRect(tabChatBtn);
                const cr = isElVisibleRect(paneChat);
                if (pr && tr && cr) {
                    const top = Math.max(tr.top - 2, pr.top + 6);
                    const bottom = Math.min(cr.bottom + 2, pr.bottom - 6);
                    return { rect: { left: pr.left + 8, top, right: pr.right - 8, bottom, width: pr.width - 16, height: Math.max(40, bottom - top) }, radius: 11, pad: 3, prefer: 'left' };
                }
                return { rect: pr, radius: 14, pad: 4, prefer: 'left' };
            }
        },
        {
            id: 'search',
            titleKey: 'tourS4Title',
            descKey: 'tourS4Desc',
            prepare() {
                if (!wrapper.classList.contains('show-popup')) setPopupPinned(true);
                switchTab('search');
                if (popupCard) popupCard.scrollTop = 0;
            },
            getTarget() {
                const pr = isElVisibleRect(popupCard);
                const tr = isElVisibleRect(tabSearchBtn);
                const cr = isElVisibleRect(paneSearch);
                if (pr && tr && cr) {
                    const top = Math.max(tr.top - 2, pr.top + 6);
                    const bottom = Math.min(cr.bottom + 2, pr.bottom - 6);
                    return { rect: { left: pr.left + 8, top, right: pr.right - 8, bottom, width: pr.width - 16, height: Math.max(40, bottom - top) }, radius: 11, pad: 3, prefer: 'left' };
                }
                return { rect: pr, radius: 14, pad: 4, prefer: 'left' };
            }
        },
        {
            id: 'ai',
            titleKey: 'tourS5Title',
            descKey: 'tourS5Desc',
            prepare() {
                if (!wrapper.classList.contains('show-popup')) setPopupPinned(true);
                switchTab('ai');
                if (popupCard) popupCard.scrollTop = 0;
            },
            getTarget() {
                const pr = isElVisibleRect(popupCard);
                const tr = isElVisibleRect(tabAiBtn);
                const cr = isElVisibleRect(paneAi);
                if (pr && tr && cr) {
                    const top = Math.max(tr.top - 2, pr.top + 6);
                    const bottom = Math.min(cr.bottom + 2, pr.bottom - 6);
                    return { rect: { left: pr.left + 8, top, right: pr.right - 8, bottom, width: pr.width - 16, height: Math.max(40, bottom - top) }, radius: 11, pad: 3, prefer: 'left' };
                }
                return { rect: pr, radius: 14, pad: 4, prefer: 'left' };
            }
        },
        {
            id: 'modules',
            titleKey: 'tourS6Title',
            descKey: 'tourS6Desc',
            prepare() {
                if (!wrapper.classList.contains('show-popup')) setPopupPinned(true);
                switchTab('modules');
                if (popupCard) popupCard.scrollTop = 0;
            },
            getTarget() {
                const pr = isElVisibleRect(popupCard);
                const tr = isElVisibleRect(tabModulesBtn);
                const cr = isElVisibleRect(paneModules);
                if (pr && tr && cr) {
                    const top = Math.max(tr.top - 2, pr.top + 6);
                    const bottom = Math.min(cr.bottom + 2, pr.bottom - 6);
                    return { rect: { left: pr.left + 8, top, right: pr.right - 8, bottom, width: pr.width - 16, height: Math.max(40, bottom - top) }, radius: 11, pad: 3, prefer: 'left' };
                }
                return { rect: pr, radius: 14, pad: 4, prefer: 'left' };
            }
        },
        {
            id: 'info',
            titleKey: 'tourS7Title',
            descKey: 'tourS7Desc',
            prepare() {
                if (!wrapper.classList.contains('show-popup')) setPopupPinned(true);
                switchTab('updates');
                const comm = paneUpdates ? paneUpdates.querySelector('.agy-community-block') : null;
                if (comm) {
                    try { comm.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) {}
                }
            },
            getTarget() {
                const comm = paneUpdates ? paneUpdates.querySelector('.agy-community-block') : null;
                const r = clampRectToPopup(isElVisibleRect(comm));
                return { rect: r || isElVisibleRect(popupCard), radius: 11, pad: 5, prefer: 'left' };
            }
        }
    ];

    function ensureTourElements() {
        if (tourBackdropEl && tourBackdropEl.isConnected && tourCardEl && tourCardEl.isConnected) return;
        tourBackdropEl = document.createElement('div');
        tourBackdropEl.id = 'agy-tour-backdrop';
        tourBackdropEl.className = 'agy-tour-backdrop';
        tourBackdropEl.setAttribute('aria-hidden', 'true');
        tourRingEl = document.createElement('div');
        tourRingEl.id = 'agy-tour-ring';
        tourRingEl.className = 'agy-tour-ring';
        tourBackdropEl.appendChild(tourRingEl);

        tourCardEl = document.createElement('dialog');
        tourCardEl.id = 'agy-tour-card';
        tourCardEl.className = 'agy-tour-card';
        tourCardEl.setAttribute('role', 'dialog');
        tourCardEl.setAttribute('aria-modal', 'true');
        tourCardEl.setAttribute('aria-labelledby', 'agy-tour-title');
        tourCardEl.setAttribute('aria-describedby', 'agy-tour-desc');
        tourCardEl.innerHTML = `
            <div class="agy-tour-arrow" aria-hidden="true"></div>
            <div class="agy-tour-head">
                <span class="agy-tour-step-pill" id="agy-tour-step-pill" aria-live="polite"></span>
                <span class="agy-tour-head-right">
                    <kbd class="agy-tour-kbd">Esc</kbd>
                    <button type="button" class="agy-tour-close" id="agy-tour-close-btn">✕</button>
                </span>
            </div>
            <h3 class="agy-tour-title" id="agy-tour-title"></h3>
            <p class="agy-tour-desc" id="agy-tour-desc"></p>
            <div class="agy-tour-dots" id="agy-tour-dots" role="tablist"></div>
            <div class="agy-tour-foot">
                <button type="button" class="agy-tour-btn ghost" id="agy-tour-left-btn"></button>
                <span class="agy-tour-foot-right">
                    <button type="button" class="agy-tour-btn secondary" id="agy-tour-guide-btn" style="display:none;"></button>
                    <button type="button" class="agy-tour-btn primary" id="agy-tour-next-btn"></button>
                </span>
            </div>
        `;

        tourSupportsPopover = typeof tourBackdropEl.showPopover === 'function' && typeof tourCardEl.showPopover === 'function';
        if (tourSupportsPopover) {
            tourBackdropEl.setAttribute('popover', 'manual');
            tourCardEl.setAttribute('popover', 'manual');
        }

        document.body.appendChild(tourBackdropEl);
        document.body.appendChild(tourCardEl);

        const dotsWrap = tourCardEl.querySelector('#agy-tour-dots');
        for (let i = 0; i < TOUR_STEPS.length; i++) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'agy-tour-dot';
            dot.dataset.step = String(i);
            dot.setAttribute('role', 'tab');
            dot.addEventListener('click', (ev) => {
                ev.stopPropagation();
                goToTourStep(i, false);
            });
            dotsWrap.appendChild(dot);
        }

        tourBackdropEl.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation();
            endTour({ restoreFocus: true });
        });
        tourCardEl.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); });
        tourCardEl.querySelector('#agy-tour-close-btn').addEventListener('click', (ev) => {
            ev.stopPropagation();
            endTour({ restoreFocus: true });
        });
        tourCardEl.querySelector('#agy-tour-left-btn').addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (tourStepIdx <= 0) {
                endTour({ restoreFocus: true });
            } else {
                goToTourStep(tourStepIdx - 1, false);
            }
        });
        tourCardEl.querySelector('#agy-tour-next-btn').addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (tourStepIdx >= TOUR_STEPS.length - 1) {
                endTour({ restoreFocus: true });
            } else {
                goToTourStep(tourStepIdx + 1, false);
            }
        });
        tourCardEl.querySelector('#agy-tour-guide-btn').addEventListener('click', (ev) => {
            ev.stopPropagation();
            endTour({ restoreFocus: false });
            void openGuidePage();
        });
    }

    function positionTourOverlay(instant) {
        if (!tourActive || !tourRingEl || !tourCardEl) return;
        const step = TOUR_STEPS[tourStepIdx];
        if (!step) return;
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        const info = step.getTarget() || {};
        const raw = info.rect;
        const pad = typeof info.pad === 'number' ? info.pad : 4;
        const radius = typeof info.radius === 'number' ? info.radius : 10;
        const prefer = info.prefer || 'left';

        const ring = raw ? {
            left: Math.max(4, Math.round(raw.left - pad)),
            top: Math.max(4, Math.round(raw.top - pad)),
            right: Math.min(vw - 4, Math.round(raw.right + pad)),
            bottom: Math.min(vh - 4, Math.round(raw.bottom + pad))
        } : {
            left: Math.round(vw / 2 - 20),
            top: Math.round(vh / 2 - 20),
            right: Math.round(vw / 2 + 20),
            bottom: Math.round(vh / 2 + 20)
        };
        ring.width = Math.max(16, ring.right - ring.left);
        ring.height = Math.max(16, ring.bottom - ring.top);

        if (instant) {
            tourRingEl.classList.add('no-anim');
            tourCardEl.classList.add('no-anim');
        }
        tourRingEl.style.left = ring.left + 'px';
        tourRingEl.style.top = ring.top + 'px';
        tourRingEl.style.width = ring.width + 'px';
        tourRingEl.style.height = ring.height + 'px';
        tourRingEl.style.borderRadius = radius >= 999 ? '9999px' : (radius + 'px');

        const cw = tourCardEl.offsetWidth || Math.min(312, vw - 24);
        const ch = tourCardEl.offsetHeight || 190;
        const gap = 14;
        const margin = 12;
        const clamp = (val, lo, hi) => (hi < lo ? lo : Math.max(lo, Math.min(val, hi)));

        const ringCx = ring.left + ring.width / 2;
        const ringCy = ring.top + ring.height / 2;

        const order = prefer === 'bottom'
            ? ['bottom', 'left', 'right', 'top']
            : ['left', 'right', 'bottom', 'top'];

        let chosenSide = 'none';
        let left = clamp(Math.round((vw - cw) / 2), margin, vw - cw - margin);
        let top = clamp(vh - ch - margin, margin, vh - ch - margin);

        for (let i = 0; i < order.length; i++) {
            const s = order[i];
            if (s === 'left' && ring.left - gap - cw >= margin && vh >= ch + margin * 2) {
                chosenSide = 'left';
                left = Math.round(ring.left - gap - cw);
                top = clamp(Math.round(ring.top + Math.min(36, Math.max(8, (ring.height - ch) / 3))), margin, vh - ch - margin);
                break;
            }
            if (s === 'right' && ring.right + gap + cw <= vw - margin && vh >= ch + margin * 2) {
                chosenSide = 'right';
                left = Math.round(ring.right + gap);
                top = clamp(Math.round(ring.top + Math.min(36, Math.max(8, (ring.height - ch) / 3))), margin, vh - ch - margin);
                break;
            }
            if (s === 'bottom' && ring.bottom + gap + ch <= vh - margin) {
                chosenSide = 'bottom';
                left = clamp(Math.round(ring.right - cw), margin, vw - cw - margin);
                top = Math.round(ring.bottom + gap);
                break;
            }
            if (s === 'top' && ring.top - gap - ch >= margin) {
                chosenSide = 'top';
                left = clamp(Math.round(ring.right - cw), margin, vw - cw - margin);
                top = Math.round(ring.top - gap - ch);
                break;
            }
        }

        tourCardEl.dataset.side = chosenSide;
        tourCardEl.style.left = left + 'px';
        tourCardEl.style.top = top + 'px';
        if (chosenSide === 'bottom' || chosenSide === 'top') {
            tourCardEl.style.setProperty('--agy-arrow-x', clamp(Math.round(ringCx - left), 20, Math.max(20, cw - 20)) + 'px');
        } else if (chosenSide === 'left' || chosenSide === 'right') {
            tourCardEl.style.setProperty('--agy-arrow-y', clamp(Math.round(ringCy - top), 22, Math.max(22, ch - 22)) + 'px');
        }

        if (instant) {
            void tourRingEl.offsetWidth;
            tourRingEl.classList.remove('no-anim');
            tourCardEl.classList.remove('no-anim');
        }
    }

    function scheduleTourReposition(instant) {
        if (tourRaf1) cancelAnimationFrame(tourRaf1);
        if (tourRaf2) cancelAnimationFrame(tourRaf2);
        tourRaf1 = requestAnimationFrame(() => {
            tourRaf1 = 0;
            positionTourOverlay(instant);
            tourRaf2 = requestAnimationFrame(() => {
                tourRaf2 = 0;
                positionTourOverlay(false);
            });
        });
    }

    function renderTourCardContent() {
        if (!tourCardEl) return;
        const step = TOUR_STEPS[tourStepIdx];
        const total = TOUR_STEPS.length;
        const isFirst = tourStepIdx === 0;
        const isLast = tourStepIdx === total - 1;
        const stepLabel = String(tk('tourStepOf') || 'Step {n} of {total}')
            .replace('{n}', String(tourStepIdx + 1))
            .replace('{total}', String(total));

        const pill = tourCardEl.querySelector('#agy-tour-step-pill');
        const closeBtn = tourCardEl.querySelector('#agy-tour-close-btn');
        const titleEl = tourCardEl.querySelector('#agy-tour-title');
        const descEl = tourCardEl.querySelector('#agy-tour-desc');
        const leftBtn = tourCardEl.querySelector('#agy-tour-left-btn');
        const nextBtn = tourCardEl.querySelector('#agy-tour-next-btn');
        const guideBtn = tourCardEl.querySelector('#agy-tour-guide-btn');

        if (pill) pill.textContent = stepLabel;
        if (closeBtn) closeBtn.setAttribute('aria-label', tk('tourCloseAria'));
        if (titleEl) titleEl.textContent = tk(step.titleKey);
        if (descEl) descEl.textContent = tk(step.descKey);
        if (leftBtn) leftBtn.textContent = isFirst ? tk('tourSkip') : tk('tourBack');
        if (nextBtn) {
            nextBtn.textContent = isLast ? tk('tourDone') : tk('tourNext');
            nextBtn.classList.toggle('done', isLast);
        }
        if (guideBtn) {
            guideBtn.textContent = tk('tourOpenGuide');
            guideBtn.style.display = isLast ? 'inline-flex' : 'none';
        }
        tourCardEl.querySelectorAll('.agy-tour-dot').forEach((d, idx) => {
            const active = idx === tourStepIdx;
            d.classList.toggle('active', active);
            d.setAttribute('aria-selected', active ? 'true' : 'false');
            d.setAttribute('aria-label', String(tk('tourStepOf') || 'Step {n} of {total}').replace('{n}', String(idx + 1)).replace('{total}', String(total)));
        });
    }

    function goToTourStep(idx, instant) {
        if (!tourActive) return;
        tourStepIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, idx));
        const step = TOUR_STEPS[tourStepIdx];
        step.prepare();
        renderTourCardContent();
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
        if (instant) positionTourOverlay(true);
        scheduleTourReposition(!!instant);
        const focusTarget = tourCardEl ? tourCardEl.querySelector('#agy-tour-next-btn') : null;
        if (focusTarget) {
            try { focusTarget.focus({ preventScroll: true }); } catch (e) {}
        }
    }

    function startTour() {
        ensureTourElements();
        closeLangDropdown();
        if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.closePopovers === 'function') {
            window.__agy_toolkit_api.closePopovers();
        }
        tourActive = true;
        tourBackdropEl.classList.add('open');
        tourCardEl.classList.add('open');
        if (tourSupportsPopover) {
            try { if (!tourBackdropEl.matches(':popover-open')) tourBackdropEl.showPopover(); } catch (e) {}
            try { if (!tourCardEl.matches(':popover-open')) tourCardEl.showPopover(); } catch (e) {}
        }
        goToTourStep(0, true);
    }

    function endTour(opts) {
        const restoreFocus = !opts || opts.restoreFocus !== false;
        if (!tourActive) return;
        tourActive = false;
        if (tourRaf1) { cancelAnimationFrame(tourRaf1); tourRaf1 = 0; }
        if (tourRaf2) { cancelAnimationFrame(tourRaf2); tourRaf2 = 0; }
        if (tourCardEl) {
            tourCardEl.classList.remove('open');
            if (tourSupportsPopover) {
                try { if (tourCardEl.matches(':popover-open')) tourCardEl.hidePopover(); } catch (e) {}
            }
        }
        if (tourBackdropEl) {
            tourBackdropEl.classList.remove('open');
            if (tourSupportsPopover) {
                try { if (tourBackdropEl.matches(':popover-open')) tourBackdropEl.hidePopover(); } catch (e) {}
            }
        }
        closePopup();
        if (typeof window.__agy_sync_portal_overlay === 'function') window.__agy_sync_portal_overlay();
        if (restoreFocus && versionBtn && versionBtn.isConnected) {
            try { versionBtn.focus({ preventScroll: true }); } catch (e) {}
        }
    }

    const onTourResizeOrScroll = () => {
        if (tourActive) positionTourOverlay(true);
    };
    window.addEventListener('resize', onTourResizeOrScroll);
    if (popupCard) popupCard.addEventListener('scroll', onTourResizeOrScroll, { passive: true });

    const btnInfoTour = document.getElementById('update-tour-action-btn');
    if (btnInfoTour) {
        btnInfoTour.addEventListener('click', (e) => {
            e.stopPropagation();
            startTour();
        });
    }

    const onOutsidePointerDown = (e) => {
        if (!e || !e.target || e.target.isConnected === false) return;
        if (tourActive) return;
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        const inLang = langDropdown.contains(e.target) || path.includes(langDropdown);
        const inWrap = wrapper.contains(e.target) || path.includes(wrapper);
        if (langDropdown.classList.contains('open') && (Date.now() - langOpenedAt) > 80 && !inLang && !inWrap) {
            closeLangDropdown();
        }
        if (wrapper.classList.contains('show-popup') && !inWrap) {
            closePopup();
        }
    };
    const onPopupKeyDown = (e) => {
        if (!e) return;
        if (tourActive) {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                endTour({ restoreFocus: true });
                return;
            }
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                e.stopPropagation();
                if (tourStepIdx < TOUR_STEPS.length - 1) goToTourStep(tourStepIdx + 1, false);
                return;
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                e.stopPropagation();
                if (tourStepIdx > 0) goToTourStep(tourStepIdx - 1, false);
                return;
            }
            if (e.key === 'Tab' && tourCardEl) {
                const focusables = Array.from(tourCardEl.querySelectorAll('button:not([disabled])')).filter((el) => {
                    const cs = getComputedStyle(el);
                    return cs.display !== 'none' && cs.visibility !== 'hidden';
                });
                if (focusables.length > 0) {
                    const first = focusables[0];
                    const last = focusables[focusables.length - 1];
                    if (e.shiftKey && (document.activeElement === first || !tourCardEl.contains(document.activeElement))) {
                        e.preventDefault();
                        last.focus();
                    } else if (!e.shiftKey && (document.activeElement === last || !tourCardEl.contains(document.activeElement))) {
                        e.preventDefault();
                        first.focus();
                    }
                }
            }
            return;
        }
        if (e.key === 'Escape') {
            closePopup();
            closeLangDropdown();
        }
    };
    const onWindowBlurClosePopup = () => {
        if (tourActive) {
            endTour({ restoreFocus: false });
            return;
        }
        closePopup();
        closeLangDropdown();
    };
    popupBackdrop.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        closePopup();
        closeLangDropdown();
    });
    const onLangCaptureClick = (e) => {
        if (!e || typeof e.clientX !== 'number' || e.clientY > 48) return;
        const swEl = document.getElementById('antigravity-lang-switcher');
        if (!swEl || swEl.style.display === 'none') return;
        if (swEl.contains(e.target)) return; // normal direct listener handles it
        if (document.querySelector('[role="dialog"], [data-base-ui-backdrop]')) return;
        const cb = btnLangMenu ? btnLangMenu.getBoundingClientRect() : null;
        if (cb && cb.width > 0 && e.clientX >= cb.left - 2 && e.clientX <= cb.right + 2 && e.clientY >= cb.top - 2 && e.clientY <= cb.bottom + 2) {
            e.preventDefault();
            e.stopPropagation();
            toggleLangDropdown();
        }
    };
    document.addEventListener('click', onLangCaptureClick, true);
    document.addEventListener('pointerdown', onOutsidePointerDown, true);
    document.addEventListener('keydown', onPopupKeyDown, true);
    window.addEventListener('blur', onWindowBlurClosePopup);
    if (popupClose) {
        popupClose.addEventListener('click', (e) => {
            e.stopPropagation();
            closePopup();
        });
    }

    const localResizeHandler = scheduleTopbarSync;
    const localPointerHandler = (e) => {
        if (e && typeof e.clientY === 'number' && e.clientY <= 84) startTopbarTrackingBurst(650);
    };
    window.addEventListener('resize', localResizeHandler);
    window.addEventListener('pointerdown', localPointerHandler, true);
    const localTopbarInterval = setInterval(() => {
        if (!document.hidden) syncTopbarPosition();
    }, 2500);

    function renderVersionState(extraStatusText) {
        if (isBusyUpdating) return;
        hasRemoteUpdate = compareSemverClient(latestGithubVersion, currentLocalVersion) > 0;
        const hasDiagErr = diagOverall === 'error' || statusFailStreak >= 2;
        versionBtn.classList.remove('state-ok', 'state-attention', 'state-checking', 'state-error');
        popupCard.classList.remove('warn-mode', 'checking-mode');
        if (tabUpdatesDot) {
            tabUpdatesDot.classList.toggle('show', hasDiagErr || hasRemoteUpdate || isUpdatePending);
            tabUpdatesDot.style.background = hasDiagErr ? '#ef4444' : '';
        }
        if (brandSub) brandSub.textContent = `v${currentLocalVersion} · ${getActiveTabSubtitle()}`;
        if (restartLbl) restartLbl.textContent = tk('btnRestartShort');
        if (restartBtn) restartBtn.title = tk('btnRestart');

        const checkedPart = lastCheckedTimeStr ? (' · ' + tk('checkedAt', { time: lastCheckedTimeStr })) : '';

        if (hasDiagErr) {
            versionBtn.classList.add('state-error');
            popupCard.classList.add('warn-mode');
            versionBtn.title = diagText('topbarErrTip');
            popupTitle.textContent = hasRemoteUpdate ? tk('updAvailable', { ver: latestGithubVersion }) : tk('updLatest');
            if (popupMeta) popupMeta.textContent = `v${currentLocalVersion}${checkedPart}`;
            popupVersionBadge.textContent = `v${currentLocalVersion}`;
            popupDesc.textContent = latestGithubChangelog || '';
            checkInstallBtn.classList.remove('primary');
            checkInstallBtn.classList.add('secondary');
            if (checkInstallLbl) checkInstallLbl.textContent = tk('btnCheckShort');
        } else if (hasRemoteUpdate) {
            versionBtn.classList.add('state-attention');
            popupCard.classList.add('warn-mode');
            versionBtn.title = tk('updAvailable', { ver: latestGithubVersion });
            popupTitle.textContent = tk('updAvailable', { ver: latestGithubVersion });
            if (popupMeta) popupMeta.textContent = `v${currentLocalVersion} → v${latestGithubVersion}`;
            popupVersionBadge.textContent = `v${latestGithubVersion}`;
            popupDesc.textContent = latestGithubChangelog || '';
            checkInstallBtn.classList.remove('secondary');
            checkInstallBtn.classList.add('primary');
            if (checkInstallLbl) checkInstallLbl.textContent = tk('btnInstallVer', { ver: latestGithubVersion });
        } else if (isUpdatePending) {
            versionBtn.classList.add('state-attention');
            popupCard.classList.add('warn-mode');
            versionBtn.title = tk('updPending');
            popupTitle.textContent = tk('updPending');
            if (popupMeta) popupMeta.textContent = `v${currentLocalVersion}${checkedPart}`;
            popupVersionBadge.textContent = `v${currentLocalVersion}`;
            popupDesc.textContent = latestGithubChangelog || '';
            checkInstallBtn.classList.remove('primary');
            checkInstallBtn.classList.add('secondary');
            if (checkInstallLbl) checkInstallLbl.textContent = tk('btnCheckShort');
        } else if (isHotUpdated) {
            versionBtn.classList.add('state-ok');
            versionBtn.title = tk('updHotDone', { ver: currentLocalVersion });
            popupTitle.textContent = tk('updHotDone', { ver: currentLocalVersion });
            if (popupMeta) popupMeta.textContent = `v${currentLocalVersion}${checkedPart}`;
            popupVersionBadge.textContent = `v${currentLocalVersion}`;
            popupDesc.textContent = (latestGithubChangelog || '') + (extraStatusText ? '\n(' + extraStatusText + ')' : '');
            checkInstallBtn.classList.remove('primary');
            checkInstallBtn.classList.add('secondary');
            if (checkInstallLbl) checkInstallLbl.textContent = tk('btnCheckShort');
        } else {
            versionBtn.classList.add('state-ok');
            versionBtn.title = `AntiGravity Features v${currentLocalVersion}`;
            popupTitle.textContent = tk('updLatest');
            if (popupMeta) popupMeta.textContent = `v${currentLocalVersion}${checkedPart}`;
            popupVersionBadge.textContent = `v${currentLocalVersion}`;
            popupDesc.textContent = latestGithubChangelog || '';
            checkInstallBtn.classList.remove('primary');
            checkInstallBtn.classList.add('secondary');
            if (checkInstallLbl) checkInstallLbl.textContent = tk('btnCheckShort');
        }
    }

    async function pullHttpHotReload(targetVersion, targetHash, changelog) {
        if (window.__antigravity_http_reloading) return false;
        const now = Date.now();
        if (window.__antigravity_last_http_reload_at && (now - window.__antigravity_last_http_reload_at) < 2500) return false;
        window.__antigravity_http_reloading = true;
        try {
            const url = 'http://127.0.0.1:39228/localization.js?v=' + encodeURIComponent(targetVersion || '') + '&cb=' + now;
            let resp = null;
            try {
                resp = await fetch(url, { cache: 'no-store' });
            } catch (e1) {
                // Retry once after 380ms in case backend is mid-Hot-Handoff (~150ms port swap)
                await new Promise((r) => setTimeout(r, 380));
                resp = await fetch(url + 'r', { cache: 'no-store' });
            }
            if (!resp || !resp.ok) return false;
            const code = await resp.text();
            if (!code || code.length < 50000 || !code.includes('ANTIGRAVITY_LOC_SUPERSEDED')) return false;
            window.__antigravity_last_loc_code = code;
            const fetchedVer = resp.headers.get('X-AG-Loc-Version') || targetVersion || currentLocalVersion;
            const fetchedHash = resp.headers.get('X-AG-Loc-Hash') || targetHash || '';
            window.__antigravity_last_http_reload_at = Date.now();
            if (fetchedHash) window.__antigravity_loaded_loc_hash = fetchedHash;
            if (fetchedVer && compareSemverClient(fetchedVer, currentLocalVersion) >= 0) {
                currentLocalVersion = fetchedVer;
                window.__antigravity_local_version = fetchedVer;
            }
            if (changelog) {
                latestGithubChangelog = changelog;
                window.__antigravity_remote_changelog = changelog;
            }
            if (typeof window.__antigravity_reload_subframes === 'function') {
                try { void window.__antigravity_reload_subframes(code); } catch (e) {}
            }
            let applied = false;
            try {
                if (wrapper && wrapper.classList.contains('show-popup')) {
                    window.__agy_reopen_popup_state = { tab: activeTab, at: Date.now() };
                }
                if (typeof window.__antigravity_reload_main === 'function') {
                    const ipcRes = await window.__antigravity_reload_main(code);
                    applied = !!(ipcRes && ipcRes.ok);
                }
                if (!applied && typeof document !== 'undefined' && document.head) {
                    const blobUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
                    const s = document.createElement('script');
                    s.src = blobUrl;
                    s.async = false;
                    s.onload = () => { try { URL.revokeObjectURL(blobUrl); s.remove(); } catch (e) {} };
                    s.onerror = () => { try { URL.revokeObjectURL(blobUrl); s.remove(); } catch (e) {} };
                    document.head.appendChild(s);
                    applied = true;
                }
            } catch (reloadErr) {
                applied = false;
            }
            return applied;
        } catch (e) {
            return false;
        } finally {
            window.__antigravity_http_reloading = false;
        }
    }

    async function checkUpdateStatus() {
        if (isBusyUpdating) return;
        try {
            const resp = await fetch('http://127.0.0.1:39228/status?ver=' + encodeURIComponent(currentLocalVersion), { cache: 'no-store' });
            if (resp.ok) {
                statusFailStreak = 0;
                const data = await resp.json();
                if (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, latestGithubVersion) > 0) {
                    latestGithubVersion = data.latestRemoteVersion;
                    window.__antigravity_remote_version = latestGithubVersion;
                }
                const statusChangelog = (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, currentLocalVersion) > 0 && data.latestRemoteChangelog)
                    ? data.latestRemoteChangelog
                    : (data.changelog || '');
                if (statusChangelog && (!hasRemoteUpdate || (data.latestRemoteVersion && compareSemverClient(data.latestRemoteVersion, latestGithubVersion) >= 0))) {
                    latestGithubChangelog = statusChangelog;
                    window.__antigravity_remote_changelog = statusChangelog;
                }
                if (typeof data.autoUpdate === 'boolean') {
                    let hasPendingLocalSync = false;
                    try { hasPendingLocalSync = localStorage.getItem('antigravity_auto_update_pending_sync') === '1'; } catch (e) {}
                    if (hasPendingLocalSync) {
                        fetch('http://127.0.0.1:39228/set-auto-update?enabled=' + (autoUpdateEnabled ? '1' : '0'))
                            .then((r) => { if (r.ok) { try { localStorage.removeItem('antigravity_auto_update_pending_sync'); } catch (e) {} } })
                            .catch(() => {});
                    } else {
                        if (autoUpdateEnabled !== data.autoUpdate) {
                            autoUpdateEnabled = data.autoUpdate;
                            renderAutoUpdateToggle();
                        }
                        persistAutoUpdateLocal(autoUpdateEnabled);
                    }
                }
                if (data.updateChannel === 'beta' || data.updateChannel === 'stable') {
                    let hasPendingChSync = false;
                    try { hasPendingChSync = localStorage.getItem('antigravity_update_channel_pending_sync') === '1'; } catch (e) {}
                    // Protect user's local 'beta' choice if server settings.json has never explicitly stored updateChannel yet!
                    const shouldPushLocal = hasPendingChSync || (data.updateChannelExplicit === false && updateChannel === 'beta' && data.updateChannel === 'stable');
                    if (shouldPushLocal) {
                        fetch('http://127.0.0.1:39228/set-update-channel?channel=' + encodeURIComponent(updateChannel))
                            .then((r) => { if (r.ok) { try { localStorage.removeItem('antigravity_update_channel_pending_sync'); } catch (e) {} } })
                            .catch(() => {});
                    } else {
                        if (updateChannel !== data.updateChannel) {
                            updateChannel = data.updateChannel;
                            renderAutoUpdateToggle();
                        }
                        persistUpdateChannelLocal(updateChannel);
                    }
                }
                if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.syncFromServerStatus === 'function') {
                    window.__agy_toolkit_api.syncFromServerStatus(data);
                }
                if (!serverLangHydrated && Object.prototype.hasOwnProperty.call(data, 'uiLang')) {
                    serverLangHydrated = true;
                    applyHydratedLangIfIdle(data.uiLang, data.preferredLocale);
                }
                isUpdatePending = !!data.asarUnpatched || !!data.backendRestartPending;
                const serverVer = data.version || '';
                const serverHash = data.localizationHash || '';
                const isDiskVersionNewer = serverVer && compareSemverClient(serverVer, currentLocalVersion) > 0;
                const isHashChanged = !!(serverHash && window.__antigravity_loaded_loc_hash && serverHash !== window.__antigravity_loaded_loc_hash);
                if (serverHash && !window.__antigravity_loaded_loc_hash && !isDiskVersionNewer) {
                    window.__antigravity_loaded_loc_hash = serverHash;
                }
                if (isDiskVersionNewer || isHashChanged) {
                    const noticeChangelog = (data.hotUpdateNotice && data.hotUpdateNotice.changelog) ? data.hotUpdateNotice.changelog : '';
                    const reloaded = await pullHttpHotReload(serverVer, serverHash, noticeChangelog);
                    if (reloaded) return;
                }
                if (data.hotUpdateNotice && data.hotUpdateNotice.to && compareSemverClient(data.hotUpdateNotice.to, currentLocalVersion) >= 0) {
                    if (!data.hotUpdateNotice.from || compareSemverClient(data.hotUpdateNotice.to, data.hotUpdateNotice.from) > 0) {
                        isHotUpdated = true;
                    }
                    currentLocalVersion = data.hotUpdateNotice.to;
                    window.__antigravity_local_version = currentLocalVersion;
                    if (data.hotUpdateNotice.changelog) latestGithubChangelog = data.hotUpdateNotice.changelog;
                }
                renderVersionState();
            }
        } catch (e) {
            statusFailStreak++;
            if (statusFailStreak >= 2) {
                diagOverall = 'error';
                diagData = {
                    ok: true,
                    overall: 'error',
                    checks: [{ id: 'daemons', status: 'error', summary: diagText('offlineSum'), detail: diagText('offlineDet') }],
                    recentErrors: ['[agy] HTTP daemon 127.0.0.1:39228 unreachable'],
                };
                renderAgyDiagnostics();
            }
            renderVersionState();
        }
    }

    async function checkGithubRemoteVersion() {
        try {
            const cb = Date.now();
            const ghResp = await fetch(`https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/version.json?cb=` + cb, { cache: 'no-store' });
            let ghMeta = ghResp.ok ? await ghResp.json() : null;
            let chosenBranch = 'main';
            if (updateChannel === 'beta') {
                try {
                    const betaResp = await fetch(`https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/beta/version.json?cb=` + cb, { cache: 'no-store' });
                    if (betaResp.ok) {
                        const betaMeta = await betaResp.json();
                        if (betaMeta && betaMeta.version && (!ghMeta || !ghMeta.version || compareSemverClient(betaMeta.version, ghMeta.version) > 0)) {
                            ghMeta = betaMeta;
                            chosenBranch = 'beta';
                        }
                    }
                } catch (betaErr) {}
            }
            if (ghMeta && ghMeta.version) {
                ghMeta._branch = chosenBranch;
                if (compareSemverClient(ghMeta.version, currentLocalVersion) >= 0) {
                    latestGithubVersion = ghMeta.version;
                    window.__antigravity_remote_version = latestGithubVersion;
                    if (ghMeta.changelog) {
                        latestGithubChangelog = ghMeta.changelog;
                        window.__antigravity_remote_changelog = latestGithubChangelog;
                    }
                } else {
                    latestGithubVersion = currentLocalVersion;
                    window.__antigravity_remote_version = latestGithubVersion;
                }
                const now = new Date();
                lastCheckedTimeStr = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                renderVersionState();
                return ghMeta;
            }
        } catch (e) {}
        return null;
    }

    async function triggerUpdateCheckAndInstall(forceInstall = false) {
        if (isBusyUpdating) return;
        isBusyUpdating = true;
        setPopupPinned(true);
        switchTab('updates');
        versionBtn.classList.remove('state-ok', 'state-attention');
        versionBtn.classList.add('state-checking');
        popupCard.classList.remove('warn-mode');
        popupCard.classList.add('checking-mode');
        popupTitle.textContent = tk('updChecking');
        checkInstallBtn.disabled = true;

        try {
            const ghMeta = await checkGithubRemoteVersion();
            const remoteVer = (ghMeta && ghMeta.version) ? ghMeta.version : latestGithubVersion;
            const isNewerOnGh = compareSemverClient(remoteVer, currentLocalVersion) > 0;
            let serverUpdated = false;
            try {
                const url = 'http://127.0.0.1:39228/check-update' + (forceInstall ? '?force=1' : '');
                const resp = await fetch(url);
                if (resp.ok) {
                    const resData = await resp.json();
                    if (resData.status === 'updated') {
                        const nextVer = resData.to || remoteVer;
                        const nextHash = resData.localizationHash || '';
                        const verChanged = compareSemverClient(nextVer, currentLocalVersion) > 0;
                        const hashChanged = !!(nextHash && window.__antigravity_loaded_loc_hash && nextHash !== window.__antigravity_loaded_loc_hash);
                        serverUpdated = true;
                        currentLocalVersion = nextVer;
                        window.__antigravity_local_version = currentLocalVersion;
                        if (verChanged || hashChanged || forceInstall) {
                            isHotUpdated = true;
                            await pullHttpHotReload(currentLocalVersion, nextHash, resData.changelog || '');
                        }
                    } else if (resData.status === 'up_to_date') {
                        if (!isNewerOnGh) isHotUpdated = false;
                        if (resData.remoteVersion && compareSemverClient(resData.remoteVersion, currentLocalVersion) >= 0) {
                            latestGithubVersion = resData.remoteVersion;
                            window.__antigravity_remote_version = latestGithubVersion;
                        }
                    } else if (resData.remoteVersion && compareSemverClient(resData.remoteVersion, currentLocalVersion) >= 0) {
                        latestGithubVersion = resData.remoteVersion;
                        window.__antigravity_remote_version = latestGithubVersion;
                    }
                }
            } catch (errServer) {}

            if (isNewerOnGh && !serverUpdated) {
                const rawBranch = (ghMeta && ghMeta._branch) ? ghMeta._branch : 'main';
                const scriptResp = await fetch(`https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/${rawBranch}/localization_injected.js?cb=` + Date.now(), { cache: 'no-store' });
                if (scriptResp.ok) {
                    const scriptCode = await scriptResp.text();
                    if (scriptCode && scriptCode.length >= 50000 && scriptCode.includes('ANTIGRAVITY_LOC_SUPERSEDED')) {
                        currentLocalVersion = remoteVer;
                        window.__antigravity_local_version = currentLocalVersion;
                        isHotUpdated = true;
                        window.__agy_reopen_popup_state = { tab: 'updates', at: Date.now() };
                        if (typeof window.__antigravity_reload_subframes === 'function') {
                            try { void window.__antigravity_reload_subframes(scriptCode); } catch (e) {}
                        }
                        if (typeof window.__antigravity_reload_main === 'function') {
                            setTimeout(() => { try { void window.__antigravity_reload_main(scriptCode); } catch (e) {} }, 50);
                        }
                    }
                }
            }

            const now = new Date();
            lastCheckedTimeStr = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
            isBusyUpdating = false;
            checkInstallBtn.disabled = false;
            renderVersionState();
        } catch (err) {
            isBusyUpdating = false;
            checkInstallBtn.disabled = false;
            renderVersionState();
        }
    }

    versionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeLangDropdown();
        if (wrapper.classList.contains('show-popup')) {
            closePopup();
            return;
        }
        const openUpdatesOnAlert = diagOverall === 'error' || statusFailStreak >= 2;
        if (openUpdatesOnAlert) diagExpanded = true;
        switchTab((openUpdatesOnAlert || hasRemoteUpdate || isUpdatePending) ? 'updates' : activeTab);
        setPopupPinned(true);
        checkGithubRemoteVersion();
    });

    checkInstallBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await triggerUpdateCheckAndInstall(!!e.shiftKey);
    });

    if (autoUpdateRow) {
        autoUpdateRow.addEventListener('click', async (e) => {
            e.stopPropagation();
            autoUpdateEditedInSession = true;
            autoUpdateEnabled = !autoUpdateEnabled;
            persistAutoUpdateLocal(autoUpdateEnabled);
            try {
                localStorage.setItem('antigravity_auto_update_pending_sync', '1');
            } catch (err) {}
            renderAutoUpdateToggle();
            renderVersionState();
            try {
                const r = await fetch('http://127.0.0.1:39228/set-auto-update?enabled=' + (autoUpdateEnabled ? '1' : '0'));
                if (r.ok) { try { localStorage.removeItem('antigravity_auto_update_pending_sync'); } catch (err) {} }
            } catch (err) {}
        });
    }

    if (betaChannelRow) {
        betaChannelRow.addEventListener('click', async (e) => {
            e.stopPropagation();
            updateChannelEditedInSession = true;
            updateChannel = updateChannel === 'beta' ? 'stable' : 'beta';
            persistUpdateChannelLocal(updateChannel);
            try {
                localStorage.setItem('antigravity_update_channel_pending_sync', '1');
            } catch (err) {}
            renderAutoUpdateToggle();
            try {
                const r = await fetch('http://127.0.0.1:39228/set-update-channel?channel=' + encodeURIComponent(updateChannel));
                if (r.ok) { try { localStorage.removeItem('antigravity_update_channel_pending_sync'); } catch (err) {} }
            } catch (err) {}
            void checkGithubRemoteVersion();
        });
    }

    if (uninstallTriggerBtn && uninstallConfirmBox) {
        uninstallTriggerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            setPopupPinned(true);
            uninstallTriggerBtn.style.display = 'none';
            uninstallConfirmBox.style.display = 'flex';
        });
    }
    if (uninstallCancelBtn) {
        uninstallCancelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            resetUninstallConfirmUI();
        });
    }
    if (uninstallConfirmBtn) {
        uninstallConfirmBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const isUnixClient = /Mac|iPhone|iPad|Linux|X11/i.test((navigator && navigator.platform) || '') || /Mac|Linux/i.test((navigator && navigator.userAgent) || '');
            const cliCmd = isUnixClient
                ? `curl -fsSL https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/uninstall.sh | bash`
                : `irm https://raw.githubusercontent.com/${AGY_GITHUB_REPO}/main/uninstall.ps1 | iex`;
            if (uninstallConfirmBtn.dataset.cliFallback === '1') {
                try { await navigator.clipboard.writeText(cliCmd); uninstallConfirmBtn.innerText = '✅ Copied!'; } catch (copyErr) {}
                return;
            }
            uninstallConfirmBtn.disabled = true;
            uninstallConfirmBtn.innerText = '⏳ …';
            try {
                const resp = await fetch('http://127.0.0.1:39228/uninstall');
                if (resp.ok) {
                    const data = await resp.json();
                    if (data && data.success) {
                        try {
                            ['antigravity_ui_lang', 'antigravity_lang', 'antigravity_preferred_locale', 'antigravity_auto_update', 'antigravity_auto_update_pending_sync', 'antigravity_update_channel', 'antigravity_update_channel_pending_sync', 'antigravity_toolkit_settings', 'agy_toolkit_settings_pending_sync', 'antigravity_prompt_bookmarks_v1', 'agy_bookmarks_pending_sync'].forEach(k => localStorage.removeItem(k));
                            if (typeof deleteAgyCookie === 'function') {
                                ['agy_toolkit_settings', 'agy_ui_lang', 'agy_pref_locale', 'agy_auto_update', 'agy_update_channel'].forEach(c => deleteAgyCookie(c));
                            }
                            if (typeof writeAgyNativeStorage === 'function') {
                                writeAgyNativeStorage({
                                    agy_toolkit_settings: null,
                                    agy_ui_lang: null,
                                    agy_pref_locale: null,
                                    agy_bookmarks_v1: null,
                                    agy_auto_update: null,
                                    agy_update_channel: null
                                });
                            }
                        } catch (lsErr) {}
                        uninstallConfirmBtn.innerText = '⏳ Restarting…';
                        return;
                    }
                }
            } catch (err) {}
            uninstallConfirmBtn.disabled = false;
            uninstallConfirmBtn.dataset.cliFallback = '1';
            uninstallConfirmBtn.innerText = '📋 Copy command';
        });
    }

    if (restartBtn) {
        restartBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (restartLbl) restartLbl.textContent = '…';
            restartBtn.disabled = true;
            try { await fetch('http://127.0.0.1:39228/restart'); } catch (err) {}
        });
    }
    if (starBtn) starBtn.addEventListener('click', (e) => { e.stopPropagation(); openExternalUrl(`https://github.com/${AGY_GITHUB_REPO}`); });
    if (supportBtn) supportBtn.addEventListener('click', (e) => { e.stopPropagation(); openExternalUrl(AGY_TRIBUTE_URL); });
    if (feedbackBtn) feedbackBtn.addEventListener('click', (e) => { e.stopPropagation(); openExternalUrl(`https://github.com/${AGY_GITHUB_REPO}/issues/new/choose`); });

    // Built-in Self-Diagnostics UI wiring (1-in-1 with CrossMem)
    const diagTitleEl = document.getElementById('agy-diag-title');
    const diagSubEl = document.getElementById('agy-diag-sub');
    const diagBadgeBtn = document.getElementById('agy-diag-badge-btn');
    const diagBadgeLbl = document.getElementById('agy-diag-badge-lbl');
    const diagListEl = document.getElementById('agy-diag-list');
    const diagRunBtn = document.getElementById('agy-diag-run-btn');
    const diagRepairBtn = document.getElementById('agy-diag-repair-btn');
    const diagReportBtn = document.getElementById('agy-diag-report-btn');
    const diagStatusMsg = document.getElementById('agy-diag-status-msg');
    const diagReportBox = document.getElementById('agy-diag-report-box');
    const diagPrivacyEl = document.getElementById('agy-diag-privacy');
    const diagNoteInp = document.getElementById('agy-diag-note-inp');
    const diagPreviewEl = document.getElementById('agy-diag-preview');
    const diagSendBtn = document.getElementById('agy-diag-send-btn');
    const diagGhBtn = document.getElementById('agy-diag-gh-btn');
    const diagCopyBtn = document.getElementById('agy-diag-copy-btn');

    function setDiagMsg(txt, isErr) {
        if (!diagStatusMsg) return;
        if (!txt) { diagStatusMsg.style.display = 'none'; return; }
        diagStatusMsg.style.display = 'block';
        diagStatusMsg.style.color = isErr ? '#fbbf24' : '#34d399';
        diagStatusMsg.textContent = txt;
    }

    function renderAgyDiagnostics() {
        if (diagTitleEl) diagTitleEl.textContent = diagText('title');
        if (diagSubEl) diagSubEl.textContent = diagText('sub');
        if (diagRunBtn) diagRunBtn.textContent = diagBusy ? diagText('running') : diagText('run');
        if (diagRepairBtn) diagRepairBtn.textContent = diagText('repair');
        if (diagReportBtn) diagReportBtn.textContent = diagText('report');
        if (diagPrivacyEl) diagPrivacyEl.textContent = '🔒 ' + diagText('privacy');
        if (diagNoteInp) diagNoteInp.placeholder = diagText('notePh');
        if (diagSendBtn) diagSendBtn.textContent = diagText('sendDirect');
        if (diagGhBtn) diagGhBtn.textContent = diagText('openGithub');
        if (diagCopyBtn) diagCopyBtn.textContent = diagText('copyReport');

        const ov = diagData?.overall || (statusFailStreak >= 2 ? 'error' : 'ok');
        diagOverall = ov;
        if (diagBadgeBtn) {
            diagBadgeBtn.className = 'agy-diag-badge ' + ov;
            const arrow = diagBadgeBtn.querySelector('span:last-child');
            if (arrow) arrow.textContent = diagExpanded ? '▴' : '▾';
        }
        if (diagBadgeLbl) {
            diagBadgeLbl.textContent = diagBusy
                ? diagText('running')
                : (ov === 'error' ? diagText('err') : (ov === 'warn' ? diagText('warn') : diagText('ok')));
        }
        if (diagListEl) {
            const checks = Array.isArray(diagData?.checks) ? diagData.checks : [];
            if (diagExpanded && checks.length) {
                diagListEl.style.display = 'flex';
                diagListEl.textContent = '';
                for (const c of checks) {
                    const row = document.createElement('div');
                    row.className = 'agy-diag-item';
                    const dot = document.createElement('span');
                    dot.className = 'agy-diag-dot ' + (c.status || 'ok');
                    const body = document.createElement('div');
                    body.style.cssText = 'flex:1;min-width:0;';
                    const ttl = document.createElement('div');
                    ttl.style.cssText = 'font-weight:600;';
                    ttl.textContent = diagText('chk_' + c.id) || c.id;
                    const sum = document.createElement('div');
                    sum.style.cssText = 'opacity:0.82;word-break:break-word;';
                    sum.textContent = String(c.summary || '');
                    body.append(ttl, sum);
                    if (c.detail && c.status !== 'ok') {
                        const det = document.createElement('div');
                        det.style.cssText = 'opacity:0.65;font-size:10px;word-break:break-word;';
                        det.textContent = String(c.detail);
                        body.append(det);
                    }
                    row.append(dot, body);
                    diagListEl.append(row);
                }
            } else {
                diagListEl.style.display = 'none';
            }
        }
        if (diagReportBox) diagReportBox.style.display = diagReportOpen ? 'flex' : 'none';
        if (diagPreviewEl) diagPreviewEl.textContent = diagReportBundle?.markdown || '';
    }

    async function loadAgyDiagnostics(silent) {
        if (diagBusy) return diagData;
        diagBusy = true;
        if (!silent) renderAgyDiagnostics();
        try {
            const r = await fetch('http://127.0.0.1:39228/api/diagnostics', { cache: 'no-store' });
            if (r.ok) {
                const d = await r.json();
                if (d && d.ok) {
                    diagData = d;
                    diagOverall = d.overall || 'ok';
                    if (diagOverall === 'error') diagExpanded = true;
                }
            }
        } catch (err) {
            diagOverall = 'error';
            diagData = {
                ok: true,
                overall: 'error',
                checks: [{ id: 'daemons', status: 'error', summary: diagText('offlineSum'), detail: diagText('offlineDet') }],
                recentErrors: ['[agy] HTTP daemon 127.0.0.1:39228 unreachable'],
            };
        } finally {
            diagBusy = false;
            renderAgyDiagnostics();
            renderVersionState();
        }
        return diagData;
    }

    async function prepareAgyBugReport() {
        const note = diagNoteInp ? diagNoteInp.value.trim() : '';
        try {
            const r = await fetch('http://127.0.0.1:39228/api/diagnostics/report-bundle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ diagnostics: diagData, userNote: note }),
            });
            if (r.ok) {
                const b = await r.json();
                if (b && b.ok) { diagReportBundle = b; renderAgyDiagnostics(); return b; }
            }
        } catch {}
        const md = `### AntiGravity Features Offline Diagnostics\n- Version: v${currentLocalVersion}\n- Status: ${diagOverall}\n- Note: ${note || '(none)'}\n- Detail: 127.0.0.1:39228 unreachable`;
        diagReportBundle = {
            ok: true,
            reportId: 'offline',
            markdown: md,
            githubIssueUrl: `https://github.com/${AGY_GITHUB_REPO}/issues/new?labels=bug,self-diagnostics&title=${encodeURIComponent('[Diagnostics] Daemon unreachable')}&body=${encodeURIComponent(md)}`,
        };
        renderAgyDiagnostics();
        return diagReportBundle;
    }

    if (diagBadgeBtn) {
        diagBadgeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            diagExpanded = !diagExpanded;
            if (!diagData && !diagBusy) void loadAgyDiagnostics(false);
            else renderAgyDiagnostics();
        });
    }
    if (diagRunBtn) {
        diagRunBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            diagExpanded = true;
            setDiagMsg('');
            void loadAgyDiagnostics(false);
        });
    }
    if (diagRepairBtn) {
        diagRepairBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            diagExpanded = true;
            diagRepairBtn.disabled = true;
            diagRepairBtn.textContent = diagText('repairing');
            setDiagMsg('');
            try {
                const r = await fetch('http://127.0.0.1:39228/api/diagnostics/repair', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ reloadBackend: diagOverall === 'error' }),
                });
                if (r.ok) {
                    const d = await r.json();
                    if (d?.diagnostics?.ok) diagData = d.diagnostics;
                    setDiagMsg(diagText('repairDone'), false);
                } else {
                    await fetch('http://127.0.0.1:39228/api/reload-backend', { method: 'POST' }).catch(() => {});
                    setDiagMsg(diagText('repairDone'), false);
                }
            } catch {
                setDiagMsg(diagText('offlineDet'), true);
            } finally {
                diagRepairBtn.disabled = false;
                renderAgyDiagnostics();
                renderVersionState();
            }
        });
    }
    if (diagReportBtn) {
        diagReportBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            diagReportOpen = !diagReportOpen;
            setDiagMsg('');
            if (diagReportOpen) {
                if (!diagData) await loadAgyDiagnostics(false);
                await prepareAgyBugReport();
            }
            renderAgyDiagnostics();
        });
    }
    if (diagSendBtn) {
        diagSendBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            diagSendBtn.disabled = true;
            diagSendBtn.textContent = diagText('sending');
            try {
                const r = await fetch('http://127.0.0.1:39228/api/diagnostics/submit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ diagnostics: diagData, userNote: diagNoteInp ? diagNoteInp.value.trim() : '' }),
                });
                const d = await r.json().catch(() => null);
                if (d?.ok) setDiagMsg(diagText('sentOk', { id: d.reportId || 'ok' }), false);
                else if (d?.notConfigured) setDiagMsg(diagText('workerNotReady'), true);
                else setDiagMsg(d?.error || diagText('workerNotReady'), true);
            } catch {
                setDiagMsg(diagText('workerNotReady'), true);
            } finally {
                diagSendBtn.disabled = false;
                renderAgyDiagnostics();
            }
        });
    }
    if (diagGhBtn) {
        diagGhBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const b = await prepareAgyBugReport();
            try { if (b?.markdown) await navigator.clipboard?.writeText?.(b.markdown); } catch {}
            if (b?.githubIssueUrl) openExternalUrl(b.githubIssueUrl);
            setDiagMsg(diagText('copied'), false);
        });
    }
    if (diagCopyBtn) {
        diagCopyBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const b = await prepareAgyBugReport();
            try { if (b?.markdown) await navigator.clipboard?.writeText?.(b.markdown); } catch {}
            setDiagMsg(diagText('copied'), false);
        });
    }
    setTimeout(() => { if (!diagData && !diagBusy) void loadAgyDiagnostics(true); }, 3500);

    const localStatusInterval = setInterval(() => {
        if (!document.hidden) checkUpdateStatus();
    }, 8000);
    const localRemoteCheckInterval = setInterval(() => {
        if (!document.hidden) checkGithubRemoteVersion();
    }, 45000);

    if (typeof window.__ag_register_disposer === 'function') {
        window.__ag_register_disposer(() => {
            clearInterval(localTopbarInterval);
            clearInterval(localStatusInterval);
            clearInterval(localRemoteCheckInterval);
            stopVectorPoll();
            try { window.removeEventListener('resize', localResizeHandler); } catch (e) {}
            try { window.removeEventListener('pointerdown', localPointerHandler, true); } catch (e) {}
            try { document.removeEventListener('click', onLangCaptureClick, true); } catch (e) {}
            try { document.removeEventListener('pointerdown', onOutsidePointerDown, true); } catch (e) {}
            try { document.removeEventListener('keydown', onPopupKeyDown, true); } catch (e) {}
            try { window.removeEventListener('blur', onWindowBlurClosePopup); } catch (e) {}
            if (localTopbarRo) { try { localTopbarRo.disconnect(); } catch (e) {} }
            if (localCornerMo) { try { localCornerMo.disconnect(); } catch (e) {} }
            if (topbarBootMo) { try { topbarBootMo.disconnect(); topbarBootMo = null; } catch (e) {} }
            clearTimeout(topbarBootRevealTimer);
            try { endTour({ restoreFocus: false }); } catch (e) {}
            try { window.removeEventListener('resize', onTourResizeOrScroll); } catch (e) {}
            try { if (popupCard) popupCard.removeEventListener('scroll', onTourResizeOrScroll); } catch (e) {}
            try { if (tourBackdropEl) tourBackdropEl.remove(); } catch (e) {}
            try { if (tourCardEl) tourCardEl.remove(); } catch (e) {}
            try { popupBackdrop.remove(); } catch (e) {}
            try { langDropdown.remove(); } catch (e) {}
        });
    }

    // Initial render & activation
    renderLangPillAndMenu();
    renderToolkitControls();
    applyToolkitUiTranslations();
    if (window.__agy_toolkit_api && typeof window.__agy_toolkit_api.refreshI18n === 'function') {
        window.__agy_toolkit_api.refreshI18n();
    }
    checkUpdateStatus();
    checkGithubRemoteVersion();
    startTopbarTrackingBurst(450);

    // Restore popup if user triggered an in-place hot-reload update while inspecting the panel
    try {
        const rs = window.__agy_reopen_popup_state;
        if (rs && rs.tab && (Date.now() - (rs.at || 0)) < 10000) {
            delete window.__agy_reopen_popup_state;
            setTimeout(() => {
                try {
                    switchTab(rs.tab);
                    setPopupPinned(true);
                } catch (e) {}
            }, 60);
        }
    } catch (e) {}

    // Boot active language cleanly (including lazy-loading non-RU OS auto-detected locales)
    const bootLang = getSavedLanguage();
    if (bootLang !== 'en') {
        if (bootLang === 'ru') {
            startObserving();
            translateTree(document.body);
        } else {
            ensureLocaleLoaded(bootLang, (code) => {
                if (getSavedLanguage() === code) {
                    restoreOriginalTree();
                    startObserving();
                    translateTree(document.body);
                }
            }).then((loaded) => {
                if (loaded && getSavedLanguage() === bootLang) {
                    startObserving();
                    translateTree(document.body);
                }
            });
        }
        broadcastLanguageToSubframes(bootLang);
    }
}
