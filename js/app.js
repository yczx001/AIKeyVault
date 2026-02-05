/**
 * AIKeyVault - 主应用逻辑
 */

// 服务商配置
const PROVIDERS = [
    {
        id: 'deepseek',
        name: 'DeepSeek',
        icon: 'icons/deepseek.svg',
        color: '#4D6BFE',
        hasBalanceApi: true,
        placeholder: 'sk-...',
        consoleUrl: 'https://platform.deepseek.com/',
        apiBaseUrl: 'https://api.deepseek.com/v1'
    },
    {
        id: 'moonshot',
        name: 'Moonshot/Kimi',
        icon: 'icons/moonshot.svg',
        color: '#8B5CF6',
        hasBalanceApi: true,
        placeholder: 'sk-...',
        consoleUrl: 'https://platform.moonshot.cn/',
        apiBaseUrl: 'https://api.moonshot.cn/v1'
    },
    {
        id: 'openai',
        name: 'OpenAI',
        icon: 'icons/openai.svg',
        color: '#000000',
        hasBalanceApi: true,
        placeholder: 'sk-...',
        consoleUrl: 'https://platform.openai.com/',
        apiBaseUrl: 'https://api.openai.com/v1'
    },
    {
        id: 'anthropic',
        name: 'Anthropic Claude',
        icon: 'icons/anthropic.svg',
        color: '#D97757',
        hasBalanceApi: false,
        placeholder: 'sk-ant-...',
        consoleUrl: 'https://console.anthropic.com/',
        apiBaseUrl: 'https://api.anthropic.com/v1'
    },
    {
        id: 'gemini',
        name: 'Google Gemini',
        icon: 'icons/gemini.svg',
        color: '#1A73E8',
        hasBalanceApi: false,
        placeholder: 'AIzaSy...',
        consoleUrl: 'https://aistudio.google.com/',
        apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta'
    },
    {
        id: 'aliyun',
        name: '阿里云百炼',
        icon: 'icons/aliyun.svg',
        color: '#FF6A00',
        hasBalanceApi: false,
        placeholder: 'sk-...',
        consoleUrl: 'https://bailian.console.aliyun.com/',
        apiBaseUrl: 'https://dashscope.aliyuncs.com/api/v1'
    },
    {
        id: 'zhipu',
        name: '智谱AI',
        icon: 'icons/zhipu.svg',
        color: '#3D5AFE',
        hasBalanceApi: false,
        placeholder: '...',
        consoleUrl: 'https://open.bigmodel.cn/',
        apiBaseUrl: 'https://open.bigmodel.cn/api/paas/v4'
    },
    {
        id: 'volcengine',
        name: '火山方舟',
        icon: 'icons/volcengine.svg',
        color: '#FF4500',
        hasBalanceApi: false,
        placeholder: '...',
        consoleUrl: 'https://console.volcengine.com/ark/',
        apiBaseUrl: 'https://ark.cn-beijing.volces.com/api/v3'
    },
    {
        id: 'nvidia',
        name: 'NVIDIA',
        icon: 'icons/nvidia.svg',
        color: '#76B900',
        hasBalanceApi: false,
        placeholder: 'nvapi-...',
        consoleUrl: 'https://build.nvidia.com/',
        apiBaseUrl: 'https://integrate.api.nvidia.com/v1'
    }
];

// 应用状态
let appState = {
    keys: {},
    balances: {},
    connectivity: {},
    currentSection: 'dashboard',
    theme: 'dark',
    lastRefreshTime: null
};

// DOM元素
let elements = {};

// localStorage keys
const STORAGE_KEYS = {
    THEME: 'aikeyvault-theme',
    BALANCES: 'aikeyvault-balances',
    CONNECTIVITY: 'aikeyvault-connectivity',
    LAST_REFRESH: 'aikeyvault-lastRefresh'
};

/**
 * 初始化应用
 */
async function initApp() {
    // 缓存DOM元素
    elements = {
        providersGrid: document.getElementById('providersGrid'),
        keysForm: document.getElementById('keysForm'),
        saveKeysBtn: document.getElementById('saveKeysBtn'),
        themeToggle: document.getElementById('themeToggle'),
        themeIcon: document.getElementById('themeIcon'),
        toast: document.getElementById('toast'),
        modal: document.getElementById('modal'),
        modalTitle: document.getElementById('modalTitle'),
        modalBody: document.getElementById('modalBody'),
        modalClose: document.getElementById('modalClose'),
        navItems: document.querySelectorAll('.nav-item'),
        sections: document.querySelectorAll('.content-section')
    };

    // 加载主题偏好
    loadTheme();

    // 加载持久化状态
    loadPersistedState();

    // 绑定事件
    bindEvents();

    // 加载保存的Keys
    await loadKeys();

    // 初始化存储模式设置
    initStorageModeSettings();

    // 渲染界面
    renderProvidersGrid();
    renderKeysForm();
}

/**
 * 初始化存储模式设置
 */
function initStorageModeSettings() {
    const currentMode = ApiService.getStorageMode();
    const radio = document.querySelector(`input[name="storageMode"][value="${currentMode}"]`);
    if (radio) radio.checked = true;

    // 绑定切换事件
    document.querySelectorAll('input[name="storageMode"]').forEach(input => {
        input.addEventListener('change', handleStorageModeChange);
    });
}

/**
 * 处理存储模式切换
 */
async function handleStorageModeChange(e) {
    const newMode = e.target.value;
    const oldMode = ApiService.getStorageMode();

    if (newMode === oldMode) return;

    // 可以在这里询问用户是否迁移数据
    if (confirm(`确认切换到"${newMode === 'server' ? '服务器' : '本地'}"存储模式吗？\n\n点击"确定"将把当前 Key 复制到新位置。\n点击"取消"仅切换模式但不迁移数据。`)) {
        try {
            // 获取旧模式下的 Keys
            // 注意：此时 ApiService.getStorageMode() 仍然是 oldMode (因为我们还没调用 setStorageMode)
            // 实际上 ApiService.getKeys() 会读取 getStorageMode(), 所以我们需要先读出来
            const currentKeys = await ApiService.getKeys();

            // 切换模式
            ApiService.setStorageMode(newMode);

            // 保存到新位置
            await ApiService.saveKeys(currentKeys);

            showToast('存储模式已切换，数据已迁移', 'success');
        } catch (error) {
            console.error('迁移失败', error);
            showToast('迁移部分失败，请检查控制台', 'error');
            // 恢复模式？或者不仅仅是提示
        }
    } else {
        // 仅切换模式
        ApiService.setStorageMode(newMode);
        showToast('存储模式已切换', 'success');
    }

    // 重新加载 Keys 并刷新界面
    await loadKeys();
    renderKeysForm();
    renderProvidersGrid();
}

/**
 * 加载持久化状态
 */
function loadPersistedState() {
    try {
        const savedBalances = localStorage.getItem(STORAGE_KEYS.BALANCES);
        const savedConnectivity = localStorage.getItem(STORAGE_KEYS.CONNECTIVITY);
        const savedLastRefresh = localStorage.getItem(STORAGE_KEYS.LAST_REFRESH);

        if (savedBalances) {
            appState.balances = JSON.parse(savedBalances);
        }
        if (savedConnectivity) {
            appState.connectivity = JSON.parse(savedConnectivity);
        }
        if (savedLastRefresh) {
            appState.lastRefreshTime = parseInt(savedLastRefresh, 10);
        }
    } catch (error) {
        console.error('加载持久化状态失败:', error);
    }
}

/**
 * 保存状态到 localStorage
 */
function savePersistedState() {
    try {
        localStorage.setItem(STORAGE_KEYS.BALANCES, JSON.stringify(appState.balances));
        localStorage.setItem(STORAGE_KEYS.CONNECTIVITY, JSON.stringify(appState.connectivity));
        if (appState.lastRefreshTime) {
            localStorage.setItem(STORAGE_KEYS.LAST_REFRESH, appState.lastRefreshTime.toString());
        }
    } catch (error) {
        console.error('保存持久化状态失败:', error);
    }
}

/**
 * 加载主题偏好
 */
function loadTheme() {
    const savedTheme = localStorage.getItem('aikeyvault-theme') || 'dark';
    appState.theme = savedTheme;
    applyTheme(savedTheme);
}

/**
 * 应用主题
 */
function applyTheme(theme) {
    if (theme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        elements.themeIcon.textContent = '☀️';
    } else {
        document.documentElement.removeAttribute('data-theme');
        elements.themeIcon.textContent = '🌙';
    }
}

/**
 * 切换主题
 */
function toggleTheme() {
    appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('aikeyvault-theme', appState.theme);
    applyTheme(appState.theme);
}

/**
 * 绑定事件处理器
 */
function bindEvents() {
    // 导航切换
    elements.navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const section = item.dataset.section;
            switchSection(section);
        });
    });

    // 保存Keys按钮
    elements.saveKeysBtn.addEventListener('click', saveKeys);

    // 主题切换按钮
    elements.themeToggle.addEventListener('click', toggleTheme);

    // 模态框关闭
    elements.modalClose.addEventListener('click', closeModal);
    elements.modal.addEventListener('click', (e) => {
        if (e.target === elements.modal) closeModal();
    });

    // ESC键关闭模态框
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

/**
 * 切换页面区域
 */
function switchSection(sectionId) {
    // 更新导航状态
    elements.navItems.forEach(item => {
        item.classList.toggle('active', item.dataset.section === sectionId);
    });

    // 切换显示区域
    elements.sections.forEach(section => {
        section.classList.toggle('active', section.id === `${sectionId}-section`);
    });

    appState.currentSection = sectionId;
}

/**
 * 加载已保存的Keys
 */
async function loadKeys() {
    try {
        appState.keys = await ApiService.getKeys();
    } catch (error) {
        showToast('加载配置失败', 'error');
    }
}

/**
 * 渲染服务商卡片网格（按是否支持余额查询分组）
 */
function renderProvidersGrid() {
    const balanceProviders = PROVIDERS.filter(p => p.hasBalanceApi);
    const otherProviders = PROVIDERS.filter(p => !p.hasBalanceApi);

    elements.providersGrid.innerHTML = `
        <!-- 刷新状态栏 -->
        <div class="refresh-status-bar" style="grid-column: 1 / -1;">
            <span class="last-refresh-text">
                <svg class="clock-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                ${appState.lastRefreshTime ? `上次刷新: ${formatRefreshTime(appState.lastRefreshTime)}` : '尚未刷新'}
            </span>
            <button class="refresh-all-btn" id="refreshAllBtnInline" onclick="refreshAllBalances()">
                <svg class="refresh-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M23 4v6h-6"></path>
                    <path d="M1 20v-6h6"></path>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                </svg>
                刷新全部
            </button>
        </div>

        <!-- 余额监控组 -->
        <div class="provider-group" style="grid-column: 1 / -1;">
            <div class="group-header">
                <h3>💰 余额监控</h3>
                <span class="group-count">${balanceProviders.length} 个服务商</span>
            </div>
            <div class="providers-grid">
                ${balanceProviders.map(p => renderProviderCard(p)).join('')}
            </div>
        </div>

        <!-- 其他服务组 -->
        <div class="provider-group" style="grid-column: 1 / -1;">
            <div class="group-header">
                <h3>🔧 其他服务</h3>
                <span class="group-count">${otherProviders.length} 个服务商</span>
            </div>
            <div class="providers-grid">
                ${otherProviders.map(p => renderProviderCard(p)).join('')}
            </div>
        </div>
    `;
}

/**
 * 渲染单个服务商卡片
 */
function renderProviderCard(provider) {
    const hasKey = !!appState.keys[provider.id];
    const balance = appState.balances[provider.id];
    const connectivity = appState.connectivity[provider.id];

    return `
        <div class="provider-card ${hasKey ? 'configured' : ''}" data-provider="${provider.id}">
            <div class="card-header">
                <div class="provider-info">
                    <div class="provider-logo svg-icon">
                        <img src="${provider.icon}" alt="${provider.name}" onerror="this.parentElement.innerHTML='${getEmojiIcon(provider.id)}'">
                    </div>
                    <span class="provider-name">${provider.name}</span>
                </div>
                <div class="provider-status-row">
                    ${hasKey ? renderConnectivityIndicator(connectivity, provider.id) : `
                        <span class="status-badge status-not-configured">○ 未配置</span>
                    `}
                </div>
            </div>
            <div class="card-body">
                ${hasKey ? renderBalanceSection(provider, balance) : renderNotConfiguredSection()}
            </div>
            <div class="card-actions">
                ${provider.hasBalanceApi && hasKey ? `
                    <button class="btn btn-secondary btn-sm btn-nowrap" onclick="queryBalance('${provider.id}')">
                        💰 查询余额
                    </button>
                ` : ''}
                <a href="${provider.consoleUrl}" target="_blank" class="btn btn-secondary btn-sm btn-nowrap">
                    🌐 控制台
                </a>
                <button class="btn btn-secondary btn-sm btn-nowrap copy-url-btn" onclick="copyApiUrl('${provider.id}')" data-url="${provider.apiBaseUrl}" title="${provider.apiBaseUrl}">
                    📋 复制URL
                </button>
            </div>
        </div>
    `;
}

/**
 * 获取备用 Emoji 图标
 */
function getEmojiIcon(providerId) {
    const icons = {
        deepseek: '🔮',
        moonshot: '🌙',
        openai: '🤖',
        anthropic: '🧠',
        gemini: '✨',
        aliyun: '☁️',
        zhipu: '🧬',
        volcengine: '🌋',
        nvidia: '💚'
    };
    return icons[providerId] || '🔑';
}

/**
 * 渲染连通性指示器（点击文字刷新）
 */
function renderConnectivityIndicator(connectivity, providerId) {
    if (!connectivity) {
        return `
            <div class="connectivity-indicator status-unknown clickable" onclick="testConnectivity('${providerId}')" title="点击测试连通性">
                <span class="connectivity-dot"></span>
                <span>未测试</span>
            </div>
        `;
    }

    if (connectivity.success) {
        return `
            <div class="connectivity-indicator status-online clickable" onclick="testConnectivity('${providerId}')" title="点击重新测试">
                <span class="connectivity-dot"></span>
                <span>已连通</span>
            </div>
        `;
    }

    return `
        <div class="connectivity-indicator status-offline clickable" onclick="testConnectivity('${providerId}')" title="点击重新测试">
            <span class="connectivity-dot"></span>
            <span>连接失败</span>
        </div>
    `;
}

/**
 * 渲染余额信息区域
 */
function renderBalanceSection(provider, balance) {
    if (!provider.hasBalanceApi) {
        return `
            <div class="balance-info">
                <div class="balance-label">状态</div>
                <div class="balance-value" style="font-size: 16px;">
                    已配置 API Key
                </div>
            </div>
        `;
    }

    if (!balance) {
        return `
            <div class="balance-info">
                <div class="balance-label">余额</div>
                <div class="balance-value loading">点击查询</div>
            </div>
        `;
    }

    if (balance.error) {
        return `
            <div class="balance-info" style="border-color: var(--accent-red);">
                <div class="balance-label">查询失败</div>
                <div class="balance-value" style="color: var(--accent-red); font-size: 14px;">${balance.error}</div>
            </div>
        `;
    }

    return `
        <div class="balance-info">
            <div class="balance-label">可用余额</div>
            <div class="balance-value">${formatBalance(balance.available, balance.currency)}</div>
            ${balance.details ? `
                <div class="balance-details">
                    ${balance.details.map(d => `
                        <div class="balance-detail-item">
                            <span class="label">${d.label}</span>
                            <span class="value">${d.value}</span>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;
}

/**
 * 渲染未配置提示
 */
function renderNotConfiguredSection() {
    return `
        <div class="balance-info">
            <div class="balance-label">状态</div>
            <div class="balance-value" style="font-size: 16px; color: var(--text-muted);">
                尚未配置API Key
            </div>
        </div>
    `;
}

/**
 * 格式化余额显示
 */
function formatBalance(amount, currency = 'CNY') {
    if (amount === undefined || amount === null) return '-';

    const symbols = {
        CNY: '¥',
        USD: '$',
        EUR: '€'
    };

    const symbol = symbols[currency] || currency + ' ';
    return `${symbol}${parseFloat(amount).toFixed(2)}`;
}

/**
 * 格式化刷新时间显示
 */
function formatRefreshTime(timestamp) {
    if (!timestamp) return '从未刷新';

    const now = Date.now();
    const diff = now - timestamp;
    const date = new Date(timestamp);

    // 格式化时间 HH:mm:ss
    const timeStr = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateStr = date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });

    // 计算相对时间
    if (diff < 60000) {
        return `${timeStr} (刚刚)`;
    } else if (diff < 3600000) {
        const minutes = Math.floor(diff / 60000);
        return `${timeStr} (${minutes}分钟前)`;
    } else if (diff < 86400000) {
        const hours = Math.floor(diff / 3600000);
        return `${timeStr} (${hours}小时前)`;
    } else {
        return `${dateStr} ${timeStr}`;
    }
}

/**
 * 渲染Keys配置表单
 */
function renderKeysForm() {
    elements.keysForm.innerHTML = PROVIDERS.map(provider => `
        <div class="form-group">
            <label>
                <img src="${provider.icon}" alt="" style="width: 18px; height: 18px; border-radius: 4px;" onerror="this.outerHTML='<span class=\\'provider-icon\\'>${getEmojiIcon(provider.id)}</span>'">
                ${provider.name}
            </label>
            <div class="input-wrapper">
                <input 
                    type="password" 
                    id="key-${provider.id}" 
                    placeholder="${provider.placeholder}"
                    value="${appState.keys[provider.id] || ''}"
                    autocomplete="off"
                    class="${appState.keys[provider.id] ? 'has-value' : ''}"
                >
                <div class="input-actions">
                    <button type="button" class="input-action-btn" onclick="toggleKeyVisibility('${provider.id}')" title="显示/隐藏">
                        <svg class="eye-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>
                    <button type="button" class="input-action-btn" onclick="copyKey('${provider.id}')" title="复制">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    // 绑定输入框change事件
    PROVIDERS.forEach(provider => {
        const input = document.getElementById(`key-${provider.id}`);
        input.addEventListener('input', () => {
            input.classList.toggle('has-value', !!input.value);
        });
    });
}

/**
 * 切换API Key可见性
 */
function toggleKeyVisibility(providerId) {
    const input = document.getElementById(`key-${providerId}`);
    if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
    }
}

/**
 * 复制API Key到剪贴板
 */
function copyKey(providerId) {
    const input = document.getElementById(`key-${providerId}`);
    if (input && input.value) {
        navigator.clipboard.writeText(input.value).then(() => {
            showToast('已复制API Key', 'success');
        });
    } else {
        showToast('没有可复制的Key', 'error');
    }
}

/**
 * 保存API Keys
 */
async function saveKeys() {
    const keys = {};

    PROVIDERS.forEach(provider => {
        const input = document.getElementById(`key-${provider.id}`);
        if (input.value.trim()) {
            keys[provider.id] = input.value.trim();
        }
    });

    try {
        elements.saveKeysBtn.disabled = true;
        elements.saveKeysBtn.innerHTML = '<span class="spinner"></span> 保存中...';

        await ApiService.saveKeys(keys);
        appState.keys = keys;

        showToast('配置保存成功！', 'success');
        renderProvidersGrid();

    } catch (error) {
        showToast('保存失败: ' + error.message, 'error');
    } finally {
        elements.saveKeysBtn.disabled = false;
        elements.saveKeysBtn.innerHTML = '<span>💾</span> 保存配置';
    }
}

/**
 * 查询单个服务商余额
 */
async function queryBalance(providerId) {
    const provider = PROVIDERS.find(p => p.id === providerId);
    if (!provider) return;

    const card = document.querySelector(`.provider-card[data-provider="${providerId}"]`);
    const btn = card.querySelector('.btn');

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';

    try {
        const balance = await ApiService.getBalance(providerId);
        appState.balances[providerId] = balance;
        appState.lastRefreshTime = Date.now();
        savePersistedState();
        renderProvidersGrid();
        showToast(`${provider.name} 余额查询成功`, 'success');
    } catch (error) {
        appState.balances[providerId] = { error: error.message };
        savePersistedState();
        renderProvidersGrid();
        showToast(`${provider.name} 查询失败: ${error.message}`, 'error');
    }
}

/**
 * 测试单个服务商连通性
 */
async function testConnectivity(providerId) {
    const provider = PROVIDERS.find(p => p.id === providerId);
    if (!provider) return;

    showToast(`正在测试 ${provider.name} 连通性...`, 'info');

    try {
        const result = await ApiService.validateKey(providerId, appState.keys[providerId]);
        appState.connectivity[providerId] = { success: result.valid };
        appState.lastRefreshTime = Date.now();
        savePersistedState();
        renderProvidersGrid();

        if (result.valid) {
            showToast(`${provider.name} 连通性测试成功`, 'success');
        } else {
            showToast(`${provider.name} 连通性测试失败: ${result.message || '无法连接'}`, 'error');
        }
    } catch (error) {
        appState.connectivity[providerId] = { success: false };
        renderProvidersGrid();
        showToast(`${provider.name} 连通性测试失败: ${error.message}`, 'error');
    }
}

/**
 * 复制API URL到剪贴板
 */
async function copyApiUrl(providerId) {
    const provider = PROVIDERS.find(p => p.id === providerId);
    if (!provider) return;

    try {
        await navigator.clipboard.writeText(provider.apiBaseUrl);
        showToast(`已复制 ${provider.name} API URL`, 'success');
    } catch (error) {
        // 降级方案：使用临时textarea
        const textarea = document.createElement('textarea');
        textarea.value = provider.apiBaseUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast(`已复制 ${provider.name} API URL`, 'success');
    }
}

/**
 * 刷新所有余额和连通性测试
 */
async function refreshAllBalances() {
    const refreshBtn = document.getElementById('refreshAllBtnInline');
    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.innerHTML = '<span class="spinner"></span> 刷新中...';
    }

    try {
        // 获取所有已配置的服务商
        const configuredProviders = PROVIDERS.filter(p => appState.keys[p.id]);

        if (configuredProviders.length === 0) {
            showToast('请先配置至少一个API Key', 'error');
            return;
        }

        // 并行执行余额查询和连通性测试
        const promises = configuredProviders.map(async (provider) => {
            // 测试连通性
            try {
                const result = await ApiService.validateKey(provider.id, appState.keys[provider.id]);
                appState.connectivity[provider.id] = { success: result.valid };
            } catch (error) {
                appState.connectivity[provider.id] = { success: false };
            }

            // 如果支持余额查询，同时查询余额
            if (provider.hasBalanceApi) {
                try {
                    const balance = await ApiService.getBalance(provider.id);
                    appState.balances[provider.id] = balance;
                } catch (error) {
                    appState.balances[provider.id] = { error: error.message };
                }
            }
        });

        await Promise.all(promises);
        appState.lastRefreshTime = Date.now();
        savePersistedState();
        renderProvidersGrid();
        showToast('全部刷新完成', 'success');
    } catch (error) {
        showToast('刷新失败: ' + error.message, 'error');
    } finally {
        const refreshBtn = document.getElementById('refreshAllBtnInline');
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.innerHTML = `<svg class="refresh-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M23 4v6h-6"></path>
                <path d="M1 20v-6h6"></path>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            刷新全部`;
        }
    }
}

/**
 * 显示Toast消息
 */
function showToast(message, type = 'info') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type} show`;

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

/**
 * 显示模态框
 */
function showModal(title, content) {
    elements.modalTitle.textContent = title;
    elements.modalBody.innerHTML = content;
    elements.modal.classList.add('show');
}

/**
 * 关闭模态框
 */
function closeModal() {
    elements.modal.classList.remove('show');
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initApp);

// 导出函数到全局（供HTML内联调用）
window.queryBalance = queryBalance;
window.testConnectivity = testConnectivity;
window.copyApiUrl = copyApiUrl;
window.switchSection = switchSection;
window.toggleKeyVisibility = toggleKeyVisibility;
window.copyKey = copyKey;
