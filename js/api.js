/**
 * API服务封装
 * 处理与后端服务器的通信
 */

const API_BASE = 'http://localhost:3000/api';

const API_STORAGE_KEYS = {
    MODE: 'aikeyvault-storage-mode', // 'server' | 'local'
    DATA: 'aikeyvault-keys'          // Local storage data
};

class ApiService {
    /**
     * 获取当前存储模式
     */
    static getStorageMode() {
        return localStorage.getItem(API_STORAGE_KEYS.MODE) || 'server';
    }

    /**
     * 设置存储模式
     */
    static setStorageMode(mode) {
        localStorage.setItem(API_STORAGE_KEYS.MODE, mode);
    }

    /**
     * 获取本地存储的Keys
     */
    static getLocalKeys() {
        try {
            return JSON.parse(localStorage.getItem(API_STORAGE_KEYS.DATA) || '{}');
        } catch (e) {
            console.error('读取本地Key失败', e);
            return {};
        }
    }

    /**
     * 保存本地Keys
     */
    static saveLocalKeys(keys) {
        localStorage.setItem(API_STORAGE_KEYS.DATA, JSON.stringify(keys));
    }

    /**
     * 获取所有已保存的API Keys
     */
    static async getKeys() {
        const mode = this.getStorageMode();
        if (mode === 'local') {
            return this.getLocalKeys();
        }

        try {
            const response = await fetch(`${API_BASE}/keys`);
            if (!response.ok) throw new Error('获取Keys失败');
            return await response.json();
        } catch (error) {
            console.error('获取Keys错误:', error);
            return {};
        }
    }

    /**
     * 保存API Keys
     * @param {Object} keys - 各服务商的API Key对象
     */
    static async saveKeys(keys) {
        const mode = this.getStorageMode();
        if (mode === 'local') {
            this.saveLocalKeys(keys);
            return { success: true };
        }

        try {
            const response = await fetch(`${API_BASE}/keys`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(keys)
            });
            if (!response.ok) throw new Error('保存Keys失败');
            return await response.json();
        } catch (error) {
            console.error('保存Keys错误:', error);
            throw error;
        }
    }

    /**
     * 查询指定服务商的余额/用量
     * @param {string} provider - 服务商ID
     */
    static async getBalance(provider) {
        const mode = this.getStorageMode();
        let headers = {};

        // 如果是本地模式，需要把key传给服务器
        if (mode === 'local') {
            const keys = this.getLocalKeys();
            const key = keys[provider];
            if (!key) {
                // 如果没有key，就不发请求了，虽然服务器也会拦截
                // 但为了保持一致性，我们尝试请求或者直接报错？
                // 现有的逻辑是依靠服务器报错，所以我们还是发请求，但是带上空的或不带header
            } else {
                headers['X-API-Key'] = key;
            }
        }

        try {
            const response = await fetch(`${API_BASE}/balance/${provider}`, {
                headers: headers
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || '查询余额失败');
            }
            return await response.json();
        } catch (error) {
            console.error(`查询${provider}余额错误:`, error);
            throw error;
        }
    }

    /**
     * 刷新所有服务商的余额
     * 注意：本地模式下，此方法可能无法正常工作，因为服务器不知道key。
     * 建议使用 getBalance 逐个查询。
     */
    static async refreshAllBalances() {
        const mode = this.getStorageMode();
        if (mode === 'local') {
            // 本地模式不支持服务器端批量刷新（因为服务器没有key）
            // 返回空对象，由调用方（前端）逐个调用 getBalance
            return {};
        }

        try {
            const response = await fetch(`${API_BASE}/balance/refresh-all`);
            if (!response.ok) throw new Error('刷新余额失败');
            return await response.json();
        } catch (error) {
            console.error('刷新余额错误:', error);
            throw error;
        }
    }

    /**
     * 验证API Key是否有效
     * @param {string} provider - 服务商ID
     * @param {string} key - API Key
     */
    static async validateKey(provider, key) {
        try {
            const response = await fetch(`${API_BASE}/validate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ provider, key })
            });
            return await response.json();
        } catch (error) {
            console.error('验证Key错误:', error);
            return { valid: false, message: error.message };
        }
    }
}

// 导出到全局
window.ApiService = ApiService;
