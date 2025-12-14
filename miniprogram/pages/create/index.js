// pages/create/index.js (V2 - 自动生成带时间戳的比赛名)
const app = getApp();
// 确保在页面方法中使用 this.data.api 或在 onLoad/onShow 中赋值
let api = app.globalData.api;

Page({
  data: {
    currentUser: null,
    selectedPlayers: [],
    recentPlayers: [],
    loadingTeammates: false,
    
    matchName: '', // 初始为空，加载用户后自动设置
    startTime: '',
    courseName: '请选择球场...',
    isPrivate: false,
    
    loading: false,
    courses: [],
    selectedCourseId: null
  },

  onLoad() {
    console.log('比赛创建页加载');
    this.setData({
      startTime: this.getCurrentTime()
    });
    this.initCurrentUser();
    this.loadCourses();
    this.loadHistoricalTeammates();
  },

  onShow() {
    const selectedCourse = wx.getStorageSync('selectedCourse');
    if (selectedCourse) {
      this.setData({
        courseName: selectedCourse.name.length > 10 ? selectedCourse.name.substring(0, 9) + '...' : selectedCourse.name,
        selectedCourseId: selectedCourse.id
      });
      wx.removeStorageSync('selectedCourse');
    }
  },

  // 获取格式化时间字符串 (YYYY-MM-DD HH:mm)
  getCurrentTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },
  
  // 生成紧凑时间戳 (YYYYMMDDHHmm) 用于比赛名
  getCompactTimestamp() {
    const now = new Date();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${now.getFullYear()}${month}${day}${hours}${minutes}`;
  },

  generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0,
        v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  async initCurrentUser() {
    try {
      // 模拟用户信息
      const userInfo = {
        username: 'Jacky', // 假设获取到的昵称
        avatar: 'https://picsum.photos/150/150',
        handicap: 12.5
      };
      
      const result = await api.users.ensureUserExists(userInfo);
      const user = result.data?.[0] || result.data;
      
      if (user) {
        // 关键修改：自动生成比赛名 "Jacky的球局202512120836"
        const autoMatchName = `${user.username}的球局${this.getCompactTimestamp()}`;
        
        this.setData({
          currentUser: user,
          matchName: autoMatchName, // 设置默认比赛名
          selectedPlayers: [{
            id: user.id,
            name: user.username,
            avatar: user.avatar,
            isCurrentUser: true
          }]
        });
        wx.setStorageSync('current_user_id', user.id);
      }
    } catch (error) {
      console.error('初始化用户失败:', error);
    }
  },

  // ... (以下所有函数保持不变：loadCourses, loadHistoricalTeammates, goBack, editMatchName, selectStartTime, selectCourse, togglePrivacy, showPlayerSelection, addSelectedPlayer, removePlayer, createMatch) ...
  
  async loadCourses() { /* ...同前... */ try { const result = await api.courses.list(); if (!result.error) { this.setData({ courses: result.data || [] }); } } catch (err) { console.error(err); } },
  async loadHistoricalTeammates() { /* ...同前... */ this.setData({ loadingTeammates: true }); try { const { data } = await api.teammates.list(this.data.currentUser?.id); this.setData({ recentPlayers: data || [] }); } catch (err) { console.error(err); } finally { this.setData({ loadingTeammates: false }); } },
  goBack() { wx.navigateBack(); },
  editMatchName() { wx.showModal({ title: '比赛名称', editable: true, content: this.data.matchName, success: (res) => { if (res.confirm && res.content) { this.setData({ matchName: res.content.trim() }); } } }); },
  selectStartTime() { const now = new Date(); const year = now.getFullYear(); const month = (now.getMonth() + 1).toString().padStart(2, '0'); const day = now.getDate().toString().padStart(2, '0'); wx.showDatePicker({ current: `${year}-${month}-${day}`, success: (res) => { const dateStr = res.date; wx.showTimePicker({ success: (timeRes) => { this.setData({ startTime: `${dateStr} ${timeRes.hour}:${timeRes.minute}` }); } }); } }); },
  selectCourse() { if (this.data.courses.length === 0) { return wx.showToast({ title: '暂无球场数据', icon: 'none' }); } const names = this.data.courses.map(c => c.name); wx.showActionSheet({ itemList: names, success: (res) => { const course = this.data.courses[res.tapIndex]; this.setData({ courseName: course.name.length > 10 ? course.name.substring(0, 9) + '...' : course.name, selectedCourseId: course.id }); } }); },
  togglePrivacy(e) { this.setData({ isPrivate: e.detail.value }); },
  showPlayerSelection() { if (this.data.recentPlayers.length === 0) { const mockFriends = [ {id: this.generateUUID(), name: '球友A', avatar: 'https://picsum.photos/151/151'}, {id: this.generateUUID(), name: '球友B', avatar: 'https://picsum.photos/152/152'} ]; this.setData({ recentPlayers: mockFriends }); } const available = this.data.recentPlayers.filter( p => !this.data.selectedPlayers.some(sp => sp.id === p.id) ); if (available.length === 0) { return wx.showToast({ title: '已无更多队友', icon: 'none' }); } const names = available.map(p => p.name); wx.showActionSheet({ itemList: names, success: (res) => { if (res.tapIndex !== -1) { this.addSelectedPlayer(available[res.tapIndex]); } } }); },
  addSelectedPlayer(player) { const newPlayers = [...this.data.selectedPlayers, { id: player.id, name: player.name, avatar: player.avatar, isCurrentUser: false }]; this.setData({ selectedPlayers: newPlayers }); },
  removePlayer(e) { const index = e.currentTarget.dataset.index; const player = this.data.selectedPlayers[index]; if (player.isCurrentUser) return; const newPlayers = this.data.selectedPlayers.filter((_, i) => i !== index); this.setData({ selectedPlayers: newPlayers }); },
  async createMatch() { if (this.data.loading) return; if (!this.data.selectedCourseId) { return wx.showToast({ title: '请选择球场', icon: 'none' }); } if (!this.data.matchName || this.data.matchName.trim() === '') { return wx.showToast({ title: '请输入比赛名称', icon: 'none' }); } this.setData({ loading: true }); try { const matchData = { name: this.data.matchName.trim(), course_id: this.data.selectedCourseId, start_time: this.data.startTime, is_private: this.data.isPrivate, status: 'active', player_names: this.data.selectedPlayers.map(p => p.name) }; const { data, error } = await api.games.create(matchData); if (error) throw new Error(error.message || '创建比赛失败'); const gameId = data?.[0]?.id; if (!gameId) throw new Error('未获取到比赛ID'); wx.setStorageSync(`game_players_${gameId}`, this.data.selectedPlayers); wx.showToast({ title: '创建成功', icon: 'success' }); setTimeout(() => { wx.redirectTo({ url: `/pages/scorecard/index?gameId=${gameId}` }); }, 1000); } catch (err) { console.error('创建失败:', err); wx.showToast({ title: '创建失败', icon: 'error' }); } finally { this.setData({ loading: false }); } }
});