// app.js

// --------------------------------------------------------
// SUPABASE API 核心逻辑 (整合自 utils/api.js)
// --------------------------------------------------------

// 辅助函数：获取本地ISO时间
function getLocalISOTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, -1);
}

// 辅助函数：构建查询参数字符串
function buildQueryString(params = {}) {
  const searchParams = [];
  
  Object.keys(params).forEach(key => {
    const value = params[key];
    if (value !== undefined && value !== null && key !== 'single') {
      
      if (key === 'select' || key === 'order') {
          searchParams.push(`${key}=${encodeURIComponent(value)}`);
      }
      
      else if (key.endsWith('_gte')) {
          const realKey = key.replace('_gte', '');
          searchParams.push(`${realKey}=gte.${encodeURIComponent(value)}`);
      }
      
      else if (key.endsWith('_lt')) {
          const realKey = key.replace('_lt', '');
          searchParams.push(`${realKey}=lt.${encodeURIComponent(value)}`);
      }
      
      else if (typeof value === 'string' && value.startsWith('in.')) {
        searchParams.push(`${key}=${encodeURIComponent(value)}`);
      } 
      
      else {
        searchParams.push(`${key}=eq.${encodeURIComponent(value)}`);
      }
    }
  });
  
  return searchParams.length > 0 ? `?${searchParams.join('&')}` : '';
}

// 辅助函数：Supabase请求封装
function supabaseRequest(method, table, params = {}, data = null) {
  const app = getApp(); // 获取全局实例来读取配置
  const SUPABASE_URL = app.globalData.apiBaseUrl;
  const SUPABASE_KEY = app.globalData.apiKey;

  return new Promise((resolve) => {
    try {
      let url = `${SUPABASE_URL}/rest/v1/${table}${buildQueryString(params)}`;
      
      const header = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      };
      
      if (params.single) {
        header['Prefer'] = 'return=representation,plurality=singular';
      } else {
        header['Prefer'] = 'return=representation';
      }
      
      console.log(`[Supabase] ${method} ${url}`);
      
      wx.request({
        url: url,
        method: method,
        header: header,
        data: data,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ data: res.data, error: null });
          } else {
            console.error(`[Supabase] Error ${res.statusCode}:`, res.data);
            resolve({ error: { message: `HTTP ${res.statusCode}`, data: res.data }, data: null });
          }
        },
        fail: (err) => {
          console.error('[Supabase] Network Error:', err);
          resolve({ error: err, data: null });
        }
      });
    } catch (error) {
      resolve({ error: error, data: null });
    }
  });
}

// --------------------------------------------------------
// API 模块定义
// --------------------------------------------------------
const api = {
  users: {
    async ensureUserExists(userInfo) {
       const { data } = await supabaseRequest('GET', 'users', { username: userInfo.username });
       if (data && data.length > 0) return { data: data[0] };
       
       const newUser = { ...userInfo, created_at: getLocalISOTime() };
       return await supabaseRequest('POST', 'users', {}, [newUser]);
    },
    async get(userId) { 
        return await supabaseRequest('GET', 'users', { id: userId, single: true, select: '*' }); 
    }
  },
  
  courses: {
    async list() { 
        return await supabaseRequest('GET', 'courses', { select: 'id,name,image_url,location,hole_data', order: 'name.asc' }); 
    }
  },
  
  games: {
    async create(gameData) { 
        return await supabaseRequest('POST', 'games', {}, [{ ...gameData, created_at: getLocalISOTime() }]); 
    },
    
    async list(params = {}) {
        const defaultParams = { 
            select: 'id,name,start_time,status,player_names,course_data', 
            order: 'start_time.asc' 
        };
        return await supabaseRequest('GET', 'games', { ...defaultParams, ...params });
    },
    
    async get(gameId) { 
        return await supabaseRequest('GET', 'games', { 
            id: gameId, 
            single: true, 
            select: '*' 
        }); 
    },
    
    async update(gameId, data) { return await supabaseRequest('PATCH', 'games', { id: gameId }, data); }
  },
  
  scores: {
    async record(data) { return await supabaseRequest('POST', 'scores', {}, [data]); },
    async createBulk(data) { return await supabaseRequest('POST', 'scores', {}, data); },
    async getGameScoresGroupedByPlayer(gameId) {
        const { data } = await supabaseRequest('GET', 'scores', { 
            game_id: gameId, 
            order: 'user_id,hole_number.asc',
            select: 'user_id,hole_number,strokes,score_date'
        });
        
        if (!data) return { data: {} };
        const grouped = {};
        data.forEach(s => {
            if (!grouped[s.user_id]) grouped[s.user_id] = [];
            grouped[s.user_id].push(s);
        });
        return { data: grouped };
    }
  },
  
  teammates: {
    async list(userId) { return { data: [] }; },
    async listHistorical(userId) { 
        return { data: [
            { id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', username: 'Tom', avatar: 'https://picsum.photos/100' },
            { id: 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', username: 'Jerry', avatar: 'https://picsum.photos/101' }
        ]}; 
    }
  }
};


// --------------------------------------------------------
// App 定义
// --------------------------------------------------------

App({
  onLaunch(options) {
    console.log('App Launch', options);

    // 🚨 核心修复：将 API 挂载到全局
    this.globalData.api = api; 
    
    this.checkUpdate();
    this.getSystemInfo();
  },

  onShow(options) {
    console.log('App Show', options);
  },

  onHide() {
    console.log('App Hide');
  },

  onError(error) {
    console.error('App Error:', error);
  },

  // 检查更新
  checkUpdate() {
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager();
      
      updateManager.onCheckForUpdate(function (res) {
        console.log('检查更新结果:', res.hasUpdate);
      });

      updateManager.onUpdateReady(function () {
        wx.showModal({
          title: '更新提示',
          content: '新版本已经准备好，是否重启应用？',
          success: function (res) {
            if (res.confirm) {
              updateManager.applyUpdate();
            }
          }
        });
      });

      updateManager.onUpdateFailed(function () {
        wx.showToast({
          title: '更新失败',
          icon: 'none'
        });
      });
    }
  },

  // 获取系统信息
  getSystemInfo() {
    try {
      const systemInfo = wx.getSystemInfoSync();
      this.globalData.systemInfo = systemInfo;
      console.log('系统信息:', systemInfo);
    } catch (err) {
      console.error('获取系统信息失败:', err);
    }
  },

  // 全局数据
  globalData: {
    userInfo: null,
    systemInfo: null,
    // API 配置保持在 globalData 中
    apiBaseUrl: 'https://ncectaebvejbujbwcgsm.supabase.co',
    apiKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jZWN0YWVidmVqYnVqYndjZ3NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzMzk3MjQsImV4cCI6MjA4MDkxNTcyNH0.A6USz09_WWEYyXlwgLovej0Z951Y0afLNj54hlSMMTE',
    api: null // 挂载点
  }
});