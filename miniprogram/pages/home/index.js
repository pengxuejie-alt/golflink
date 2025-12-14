// home/index.js

// 引入 API 工具 (路径根据您的目录结构修正)
const app = getApp();
// 确保在页面方法中使用 this.data.api 或在 onLoad/onShow 中赋值
let api = app.globalData.api;


Page({
    data: {
        userInfo: {
            name: '球友',
            avatarUrl: 'https://picsum.photos/150/150',
            handicap: 'N/A'
        },
        weather: {
            location: '获取中...',
            temperature: '--°C',
            desc: '加载中...',
            wind: '-',
            uv: '-'
        },
        matches: [], 
        loading: true, 
        currentUserId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11' // **TODO: 替换为实际登录的用户ID**
    },

    onLoad: function (options) {
        this.loadInitialData();
    },

    onShow: function () {
        this.loadInitialData(); 
    },
    
    // --------------------------------------------------------
    // 核心数据加载方法
    // --------------------------------------------------------

    loadInitialData: async function() {
        if (!this.data.loading) {
            this.setData({ loading: true });
        }
        
        await Promise.all([
            this.loadUserData(),
            this.loadMatches()
        ]).catch(err => {
            console.error("加载首页数据失败:", err);
            wx.showToast({ title: '数据加载失败', icon: 'none' });
        });

        this.setData({ loading: false });
        this.loadWeatherData();
    },

    loadUserData: async function() {
        try {
            const userId = this.data.currentUserId; 
            const { data: res, error } = await api.users.get(userId);

            if (error || !res) throw new Error(error ? error.message : 'No user data');
            
            this.setData({
                'userInfo.name': res.username || '球友',
                'userInfo.avatarUrl': res.avatar || 'https://picsum.photos/150/150',
                'userInfo.handicap': res.handicap ? res.handicap.toFixed(1) : 'N/A'
            });

        } catch (e) {
            console.error('获取用户数据失败', e);
        }
    },

    loadWeatherData: async function() {
        // 由于 api.js 中没有天气 API，此处使用模拟数据
        const res = { 
            location: '广州·麓湖',
            temperature: '25°C', 
            desc: '晴朗 · 完美击球日',
            wind: '0-2级',
            uv: '中等'
        };

        this.setData({
            weather: res
        });
    },

    loadMatches: async function() {
        try {
            // 筛选用户参与或创建的 24 小时内的比赛
            const now = new Date();
            const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000); 
            
            const params = {
                start_time_gte: yesterday.toISOString(), 
                status: 'in.(live,upcoming)',
                // TODO: 实际 Supabase 查询需要根据 player_ids 或 rpc 筛选
            };

            const { data: res, error } = await api.games.list(params);
            
            if (error) throw new Error(error.message);

            this.setData({
                matches: (res || []).map(item => ({
                    id: item.id,
                    name: item.name,
                    courseName: item.course_name || '球场名称',
                    date: this.formatMatchTime(item.start_time),
                    status: item.status, 
                    courseImage: item.image_url || 'https://picsum.photos/400/250',
                    players: item.player_names ? item.player_names.map(name => ({ avatar: 'https://picsum.photos/50/50' })) : []
                }))
            });

        } catch (e) {
            console.error('获取比赛列表失败', e);
            this.setData({ matches: [] });
        }
    },

    formatMatchTime: function(isoTime) {
        const date = new Date(isoTime);
        const day = date.toDateString().includes(new Date().toDateString().split(' ').slice(0, 3).join(' ')) ? '今天' : date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
        return `${day} ${timeStr}`;
    },

    // --------------------------------------------------------
    // 事件和跳转逻辑 (goToCreate 响应组件 actiontap)
    // --------------------------------------------------------

    goToCreate: function() {
        const targetPath = '/pages/create/index'; 
        wx.navigateTo({
            url: targetPath,
            fail: () => wx.showToast({ title: '跳转失败', icon: 'none' })
        });
    },
    
    goToTournaments: function() { console.log('跳转到赛事广场'); },
    viewAllMatches: function() { console.log('查看全部比赛'); },
    enterMatch: function(e) { console.log('进入比赛详情/记分卡, ID:', e.currentTarget.dataset.matchId); },
    enterScorecard: function(e) { console.log('直接进入记分页面, ID:', e.currentTarget.dataset.matchId); },
    goToVideos: function() { console.log('跳转到视频页'); },
    goToFriends: function() { console.log('跳转到球友页'); },
    goToHistory: function() { console.log('跳转到历史页'); },
    goToProfile: function() { console.log('跳转到我的页'); },
});