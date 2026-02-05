/**
 * AIKeyVault - Express服务器
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());

// 静态文件服务
app.use(express.static(path.join(__dirname, '..')));

// 数据文件路径
const DATA_DIR = path.join(__dirname, '..', 'data');
const KEYS_FILE = path.join(DATA_DIR, 'keys.json');

// 确保数据目录存在
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 确保keys.json存在
if (!fs.existsSync(KEYS_FILE)) {
    fs.writeFileSync(KEYS_FILE, JSON.stringify({}), 'utf-8');
}

// 导入各服务商API服务
const providers = require('./services/providers');

// ========== API路由 ==========

/**
 * 获取所有已保存的API Keys
 */
app.get('/api/keys', (req, res) => {
    try {
        const keys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf-8'));
        // 返回时对key进行遮罩处理
        const maskedKeys = {};
        for (const [provider, key] of Object.entries(keys)) {
            if (key) {
                maskedKeys[provider] = key; // 前端需要完整key来显示状态
            }
        }
        res.json(maskedKeys);
    } catch (error) {
        console.error('读取Keys失败:', error);
        res.status(500).json({ error: '读取配置失败' });
    }
});

/**
 * 保存API Keys
 */
app.post('/api/keys', (req, res) => {
    try {
        const keys = req.body;
        fs.writeFileSync(KEYS_FILE, JSON.stringify(keys, null, 2), 'utf-8');
        res.json({ success: true, message: '保存成功' });
    } catch (error) {
        console.error('保存Keys失败:', error);
        res.status(500).json({ error: '保存配置失败' });
    }
});

/**
 * 查询指定服务商的余额
 */
app.get('/api/balance/:provider', async (req, res) => {
    const { provider } = req.params;
    const providedKey = req.headers['x-api-key'];

    try {
        let apiKey = providedKey;

        // 如果没提供key，尝试从本地文件读取
        if (!apiKey) {
            const keys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf-8'));
            apiKey = keys[provider];
        }

        if (!apiKey) {
            return res.status(400).json({ error: '未配置API Key' });
        }

        // 调用对应服务商的余额查询
        const balance = await providers.getBalance(provider, apiKey);
        res.json(balance);

    } catch (error) {
        console.error(`查询${provider}余额失败:`, error);
        res.status(500).json({ error: error.message || '查询余额失败' });
    }
});

/**
 * 刷新所有服务商的余额
 */
app.get('/api/balance/refresh-all', async (req, res) => {
    try {
        const keys = JSON.parse(fs.readFileSync(KEYS_FILE, 'utf-8'));
        const results = {};

        // 并行查询所有已配置的服务商
        const promises = Object.entries(keys).map(async ([provider, apiKey]) => {
            if (apiKey && providers.supportsBalanceApi(provider)) {
                try {
                    results[provider] = await providers.getBalance(provider, apiKey);
                } catch (error) {
                    results[provider] = { error: error.message };
                }
            }
        });

        await Promise.all(promises);
        res.json(results);

    } catch (error) {
        console.error('刷新余额失败:', error);
        res.status(500).json({ error: '刷新余额失败' });
    }
});

/**
 * 验证API Key
 */
app.post('/api/validate', async (req, res) => {
    const { provider, key } = req.body;

    try {
        const result = await providers.validateKey(provider, key);
        res.json(result);
    } catch (error) {
        res.json({ valid: false, message: error.message });
    }
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   🔑 AIKeyVault 服务已启动                              ║
║                                                        ║
║   访问地址: http://localhost:${PORT}                     ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
    `);
});
