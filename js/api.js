/**
 * API服务封装
 * 处理与后端服务器的通信
 */

const API_BASE = 'http://localhost:3000/api';

class ApiService {
    /**
     * 获取所有已保存的API Keys
     */
    static async getKeys() {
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
        try {
            const response = await fetch(`${API_BASE}/balance/${provider}`);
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
     */
    static async refreshAllBalances() {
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
