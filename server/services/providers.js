/**
 * 各服务商API服务封装
 * 负责与各AI服务商的API进行通信
 */

// 支持余额API的服务商列表
const BALANCE_API_PROVIDERS = ['deepseek', 'moonshot', 'openai'];

// 各服务商的API配置
const PROVIDER_CONFIG = {
    deepseek: {
        name: 'DeepSeek',
        baseUrl: 'https://api.deepseek.com',
        modelsEndpoint: '/models'
    },
    moonshot: {
        name: 'Moonshot',
        baseUrl: 'https://api.moonshot.cn/v1',
        modelsEndpoint: '/models'
    },
    openai: {
        name: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1',
        modelsEndpoint: '/models'
    },
    anthropic: {
        name: 'Anthropic',
        baseUrl: 'https://api.anthropic.com/v1',
        modelsEndpoint: '/models'
    },
    gemini: {
        name: 'Google Gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        modelsEndpoint: '/models'
    },
    aliyun: {
        name: '阿里云百炼',
        baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
        modelsEndpoint: '/models'
    },
    zhipu: {
        name: '智谱AI',
        baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
        modelsEndpoint: '/models'
    },
    volcengine: {
        name: '火山方舟',
        baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
        modelsEndpoint: '/models'
    },
    nvidia: {
        name: 'NVIDIA',
        baseUrl: 'https://integrate.api.nvidia.com/v1',
        modelsEndpoint: '/models'
    }
};

/**
 * 检查服务商是否支持余额API
 */
function supportsBalanceApi(provider) {
    return BALANCE_API_PROVIDERS.includes(provider);
}

/**
 * 获取服务商余额
 * @param {string} provider - 服务商ID
 * @param {string} apiKey - API Key
 */
async function getBalance(provider, apiKey) {
    switch (provider) {
        case 'deepseek':
            return await getDeepSeekBalance(apiKey);
        case 'moonshot':
            return await getMoonshotBalance(apiKey);
        case 'openai':
            return await getOpenAIBalance(apiKey);
        default:
            throw new Error(`服务商 ${provider} 不支持余额查询API`);
    }
}

/**
 * DeepSeek余额查询
 * API文档: https://api.deepseek.com/user/balance
 */
async function getDeepSeekBalance(apiKey) {
    const response = await fetch('https://api.deepseek.com/user/balance', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`DeepSeek API错误: ${response.status} - ${error}`);
    }

    const data = await response.json();

    // 标准化返回格式
    return {
        available: data.balance_infos?.[0]?.total_balance || data.total_balance || 0,
        currency: data.balance_infos?.[0]?.currency || 'CNY',
        details: [
            {
                label: '赠送余额',
                value: formatCurrency(data.balance_infos?.[0]?.granted_balance || data.granted_balance || 0, data.balance_infos?.[0]?.currency || 'CNY')
            },
            {
                label: '充值余额',
                value: formatCurrency(data.balance_infos?.[0]?.topped_up_balance || data.topped_up_balance || 0, data.balance_infos?.[0]?.currency || 'CNY')
            }
        ],
        raw: data
    };
}

/**
 * Moonshot/Kimi余额查询
 * API文档: https://api.moonshot.cn/v1/users/me/balance
 */
async function getMoonshotBalance(apiKey) {
    const response = await fetch('https://api.moonshot.cn/v1/users/me/balance', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Moonshot API错误: ${response.status} - ${error}`);
    }

    const data = await response.json();

    // Moonshot返回的是data字段
    const balanceData = data.data || data;

    return {
        available: balanceData.available_balance || 0,
        currency: 'CNY',
        details: [
            {
                label: '代金券余额',
                value: formatCurrency(balanceData.voucher_balance || 0, 'CNY')
            },
            {
                label: '现金余额',
                value: formatCurrency(balanceData.cash_balance || 0, 'CNY')
            }
        ],
        raw: data
    };
}

/**
 * OpenAI余额查询
 * 注意: OpenAI API需要组织级权限，可能会失败
 */
async function getOpenAIBalance(apiKey) {
    // 尝试获取credit grants
    try {
        const response = await fetch('https://api.openai.com/v1/dashboard/billing/credit_grants', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            // 如果credit_grants接口不可用，返回提示信息
            return {
                available: null,
                currency: 'USD',
                error: 'OpenAI标准API不支持余额查询，请访问控制台查看',
                details: [
                    { label: '状态', value: 'API Key有效' },
                    { label: '提示', value: '请访问platform.openai.com查看余额' }
                ]
            };
        }

        const data = await response.json();

        return {
            available: data.total_available || 0,
            currency: 'USD',
            details: [
                { label: '已使用', value: formatCurrency(data.total_used || 0, 'USD') },
                { label: '已授予', value: formatCurrency(data.total_granted || 0, 'USD') }
            ],
            raw: data
        };
    } catch (error) {
        return {
            available: null,
            currency: 'USD',
            error: 'OpenAI API暂不可用',
            details: [
                { label: '提示', value: '请访问platform.openai.com查看余额' }
            ]
        };
    }
}

/**
 * 验证API Key是否有效（连通性测试）
 * 对所有服务商进行通用的连通性测试
 */
async function validateKey(provider, apiKey) {
    try {
        const config = PROVIDER_CONFIG[provider];
        if (!config) {
            return { valid: false, message: `未知服务商: ${provider}` };
        }

        // 根据不同服务商使用不同的验证方式
        switch (provider) {
            case 'deepseek':
                return await validateDeepSeek(apiKey);
            case 'moonshot':
                return await validateMoonshot(apiKey);
            case 'openai':
                return await validateOpenAI(apiKey);
            case 'anthropic':
                return await validateAnthropic(apiKey);
            case 'gemini':
                return await validateGemini(apiKey);
            case 'aliyun':
                return await validateAliyun(apiKey);
            case 'zhipu':
                return await validateZhipu(apiKey);
            case 'volcengine':
                return await validateVolcengine(apiKey);
            case 'nvidia':
                return await validateNvidia(apiKey);
            default:
                return { valid: true, message: '无法验证，但已保存' };
        }
    } catch (error) {
        return { valid: false, message: error.message };
    }
}

/**
 * DeepSeek连通性验证
 */
async function validateDeepSeek(apiKey) {
    const response = await fetch('https://api.deepseek.com/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    const error = await response.text();
    throw new Error(`DeepSeek: ${response.status} - ${error}`);
}

/**
 * Moonshot连通性验证
 */
async function validateMoonshot(apiKey) {
    const response = await fetch('https://api.moonshot.cn/v1/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    const error = await response.text();
    throw new Error(`Moonshot: ${response.status} - ${error}`);
}

/**
 * OpenAI连通性验证
 */
async function validateOpenAI(apiKey) {
    const response = await fetch('https://api.openai.com/v1/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    const error = await response.text();
    throw new Error(`OpenAI: ${response.status} - ${error}`);
}

/**
 * Anthropic连通性验证
 */
async function validateAnthropic(apiKey) {
    // Anthropic使用x-api-key header
    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'claude-3-haiku-20240307',
            max_tokens: 1,
            messages: [{ role: 'user', content: 'Hi' }]
        })
    });

    // 即使返回错误，只要不是认证错误就说明key格式正确
    if (response.ok || response.status === 400) {
        return { valid: true, message: '连接成功' };
    }

    if (response.status === 401) {
        throw new Error('API Key无效');
    }

    const error = await response.text();
    throw new Error(`Anthropic: ${response.status} - ${error}`);
}

/**
 * Google Gemini连通性验证
 */
async function validateGemini(apiKey) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
        method: 'GET'
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    const error = await response.text();
    throw new Error(`Gemini: ${response.status} - ${error}`);
}

/**
 * 阿里云百炼连通性验证
 */
async function validateAliyun(apiKey) {
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    // 阿里云可能返回不同的错误格式
    if (response.status === 401 || response.status === 403) {
        throw new Error('API Key无效');
    }

    return { valid: true, message: '连接成功（无法完全验证）' };
}

/**
 * 智谱AI连通性验证
 */
async function validateZhipu(apiKey) {
    // 智谱AI使用JWT格式的API Key
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    if (response.status === 401) {
        throw new Error('API Key无效');
    }

    return { valid: true, message: '连接成功（无法完全验证）' };
}

/**
 * 火山方舟连通性验证
 */
async function validateVolcengine(apiKey) {
    const response = await fetch('https://ark.cn-beijing.volces.com/api/v3/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    if (response.status === 401) {
        throw new Error('API Key无效');
    }

    return { valid: true, message: '连接成功（无法完全验证）' };
}

/**
 * NVIDIA连通性验证
 */
async function validateNvidia(apiKey) {
    const response = await fetch('https://integrate.api.nvidia.com/v1/models', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        }
    });

    if (response.ok) {
        return { valid: true, message: '连接成功' };
    }

    if (response.status === 401) {
        throw new Error('API Key无效');
    }

    return { valid: true, message: '连接成功（无法完全验证）' };
}

/**
 * 格式化货币
 */
function formatCurrency(amount, currency) {
    const symbols = { CNY: '¥', USD: '$', EUR: '€' };
    const symbol = symbols[currency] || currency + ' ';
    return `${symbol}${parseFloat(amount || 0).toFixed(2)}`;
}

module.exports = {
    getBalance,
    validateKey,
    supportsBalanceApi,
    PROVIDER_CONFIG
};
