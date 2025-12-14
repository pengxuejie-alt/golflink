// pages/scorecard/index.js

const app = getApp();
// 确保在页面方法中使用 this.data.api 或在 onLoad/onShow 中赋值
let api = app.globalData.api;

Page({
    data: {
        gameId: null,
        matchInfo: {},          
        holePars: Array(18).fill(4), // 默认填充 18 个 Par 4
        players: [],            
        scoresData: {},         // {playerId: [{hole_number, strokes, strokeDiff, className}, ...]}
        summaryData: {},        // {playerId: {totalStrokes, totalDiff, ...}}

        currentHole: 1,         
        showModal: false,       
        modalData: {            
            holeNumber: 1,
            par: 4,
            modalPlayers: []    
        },
        
        loading: true,
        holeScrollLeft: 0,
        showQRCodeModal: false,
        qrCodeUrl: '/images/qrcode-placeholder.png',
        canRenderTable: false // 只有当 players.length > 0 时才设为 true
    },

    onLoad: function (options) {
        const gameId = options.gameId;
        if (!gameId) {
            wx.showToast({ title: '缺少比赛ID', icon: 'error' });
            setTimeout(() => { wx.navigateBack(); }, 1500);
            return;
        }
        this.setData({ gameId });
        this.loadGameData(gameId);
    },

    // --------------------------------------------------------
    // I. 核心数据加载 (读取 course_data.hole_data)
    // --------------------------------------------------------

    async loadGameData(gameId) {
        this.setData({ loading: true, canRenderTable: false }); 
        
        try {
            const { data: game, error: gameError } = await api.games.get(gameId);
            
            if (gameError) throw new Error(`Supabase Error: ${gameError.message}`);
            if (!game || !game.id) throw new Error('未找到该比赛数据或权限不足');
            
            // 1. 确保 holePars 数组长度为 18 (读取新字段)
            let holePars = [];
            if (game.course_data && game.course_data.hole_data && game.course_data.hole_data.hole_pars && game.course_data.hole_data.hole_pars.length === 18) {
                holePars = game.course_data.hole_data.hole_pars;
            } else {
                // 如果数据库字段缺失，使用默认填充
                holePars = Array(18).fill(4); 
            }
            
            const playersList = game.players || []; 
            
            this.setData({
                matchInfo: game,
                holePars: holePars, 
                players: playersList,
                canRenderTable: playersList.length > 0
            });

            if (playersList.length > 0) {
                await this.loadScores(gameId, playersList, holePars);
                this.updateCurrentHoleAndModal(1); 
            }

        } catch (e) {
            console.error('致命错误: loadGameData 异常', e.message);
            wx.showModal({
                title: '加载失败',
                content: `无法获取比赛数据。原因: ${e.message}`,
                showCancel: false
            });
            this.setData({ canRenderTable: false });
        } finally {
            this.setData({ loading: false });
        }
    },

    async loadScores(gameId, players, holePars) {
        const { data: groupedScores, error } = await api.scores.getGameScoresGroupedByPlayer(gameId);
        if (error) throw new Error(error.message);

        const newScoresData = {};
        const newSummaryData = {};

        players.forEach(player => {
            newScoresData[player.id] = this.formatPlayerScores(groupedScores[player.id] || [], holePars);
            newSummaryData[player.id] = this.calculateSummary(newScoresData[player.id], holePars);
        });

        this.setData({
            scoresData: newScoresData,
            summaryData: newSummaryData,
        });
    },

    // --------------------------------------------------------
    // II. 记分模态框操作与逻辑
    // --------------------------------------------------------

    openScoreModal(e) {
        // 点击表格单元格触发
        this.updateCurrentHoleAndModal(this.data.currentHole);
        this.setData({ showModal: true });
    },
    
    closeScoreModal() {
        this.setData({ showModal: false });
    },

    switchHole(e) {
        const holeNumber = e.currentTarget.dataset.hole;
        this.updateCurrentHoleAndModal(holeNumber);
        // 实现横向滚动定位
        this.setData({ holeScrollLeft: (holeNumber - 1) * 90 }); 
    },

    updateCurrentHoleAndModal(holeNumber) {
        const par = this.data.holePars[holeNumber - 1];
        
        // 准备模态框中的玩家数据
        const modalPlayers = this.data.players.map(player => {
            const currentScore = this.data.scoresData[player.id] ? 
                                 this.data.scoresData[player.id].find(s => s.hole_number === holeNumber) : null;
            
            return {
                playerId: player.id,
                playerName: player.name,
                playerAvatar: player.avatar,
                par: par,
                strokes: currentScore ? currentScore.strokes : 0, 
                strokeDiff: currentScore ? currentScore.strokeDiff : 0,
                className: currentScore ? currentScore.className : 'even'
            };
        });

        this.setData({
            currentHole: holeNumber,
            'modalData.holeNumber': holeNumber,
            'modalData.par': par,
            'modalData.modalPlayers': modalPlayers
        });
    },

    adjustSingleStrokeDiff(e) {
        const { op, playerIndex } = e.currentTarget.dataset;
        const modalPlayers = this.data.modalData.modalPlayers;
        let player = modalPlayers[playerIndex];
        
        let newStrokes = player.strokes;

        if (op === 'plus') {
            newStrokes = player.strokes + 1;
        } else if (op === 'minus' && player.strokes > 0) {
            newStrokes = player.strokes - 1;
        }
        
        if (newStrokes < 0) newStrokes = 0;

        player.strokes = newStrokes;
        player.strokeDiff = newStrokes > 0 ? newStrokes - player.par : 0;
        player.className = this.getDiffClassName(player.strokeDiff); 

        this.setData({ 'modalData.modalPlayers': modalPlayers });
    },

    clearSingleScore(e) {
        const { playerIndex } = e.currentTarget.dataset;
        const modalPlayers = this.data.modalData.modalPlayers;
        
        modalPlayers[playerIndex].strokes = 0;
        modalPlayers[playerIndex].strokeDiff = 0;
        modalPlayers[playerIndex].className = 'even';
        
        this.setData({ 'modalData.modalPlayers': modalPlayers });
    },

    clearAllScoresInModal() {
        const modalPlayers = this.data.modalData.modalPlayers.map(p => ({
            ...p,
            strokes: 0,
            strokeDiff: 0,
            className: 'even'
        }));
        this.setData({ 'modalData.modalPlayers': modalPlayers });
    },

    // --------------------------------------------------------
    // III. 核心：数据保存到 Supabase
    // --------------------------------------------------------

    async confirmScore() {
        const { gameId, modalData } = this.data;
        const { holeNumber, modalPlayers } = modalData;
        
        const scoresToSave = modalPlayers
            .filter(p => p.strokes > 0) 
            .map(p => ({
                game_id: gameId,
                user_id: p.playerId,
                hole_number: holeNumber,
                strokes: p.strokes,
                score_date: new Date().toISOString()
            }));

        if (scoresToSave.length === 0) {
            wx.showToast({ title: '未记录有效成绩', icon: 'none' });
            this.closeScoreModal();
            return;
        }

        wx.showLoading({ title: '保存中...' });
        try {
            // 使用 api.scores.createBulk 进行批量插入/更新
            const { error } = await api.scores.createBulk(scoresToSave);
            
            if (error) throw new Error(error.message);

            wx.showToast({ title: '保存成功', icon: 'success' });
            this.closeScoreModal();
            
            // 重新加载分数数据和汇总，并自动切换到下一洞
            await this.loadScores(gameId, this.data.players, this.data.holePars); 
            
            const nextHole = holeNumber + 1;
            if (nextHole <= 18) {
                this.updateCurrentHoleAndModal(nextHole);
            }

        } catch (e) {
            console.error('保存成绩失败:', e);
            wx.showToast({ title: '保存失败: ' + (e.message || '网络错误'), icon: 'error' });
        } finally {
            wx.hideLoading();
        }
    },
    
    // --------------------------------------------------------
    // IV. 辅助函数和页面操作
    // --------------------------------------------------------

    goBack() { wx.navigateBack(); },
    
    saveScores() {
        // 导航栏的保存按钮，触发当前洞的保存逻辑
        if (this.data.showModal) {
            this.confirmScore();
        } else {
            // 引导用户打开模态框记分
            wx.showToast({ title: '请点击单元格录入成绩', icon: 'none' });
        }
    },
    
    showQRCodeModal() { this.setData({ showQRCodeModal: true }); },
    hideQRCodeModal() { this.setData({ showQRCodeModal: false }); },


    // 辅助函数：根据差异获取样式类名
    getDiffClassName(diff) {
        if (diff > 0) return 'positive';
        if (diff < 0) return 'negative';
        return 'even';
    },

    formatPlayerScores(rawScores, holePars) {
        // 使用 holePars 的长度来驱动渲染数组的创建
        return Array(holePars.length).fill(null).map((_, index) => {
            const holeNumber = index + 1;
            const par = holePars[index];
            const score = rawScores.find(s => s.hole_number === holeNumber);
            
            let strokes = score ? score.strokes : 0;
            let strokeDiff = strokes > 0 ? strokes - par : 0;

            return {
                hole_number: holeNumber,
                strokes: strokes,
                strokeDiff: strokeDiff,
                className: this.getDiffClassName(strokeDiff)
            };
        });
    },

    calculateSummary(scores, holePars) {
        // TODO: 完善汇总计算逻辑 (前九/后九/总差)
        const totalStrokes = scores.reduce((sum, s) => sum + s.strokes, 0);
        const totalPar = holePars.reduce((sum, p) => sum + p, 0);
        const totalDiff = totalStrokes - totalPar;

        return {
            totalStrokes: totalStrokes,
            totalDiff: totalDiff,
            totalDiffClass: this.getDiffClassName(totalDiff),
            frontDiff: totalDiff, // 占位
            backDiff: 0,  // 占位
        };
    },

    completeMatch() {
        wx.showToast({ title: '比赛完成逻辑待实现', icon: 'none' });
        // TODO: 调用 API 将 game status 更新为 'finished'
    }
});