Component({
  properties: {
      isLoading: { type: Boolean, value: false }, // 是否显示加载中
      isDataEmpty: { type: Boolean, value: false }, // 是否显示空状态
      
      // 加载状态配置
      loadingText: { type: String, value: '数据加载中...' },
      hideSpinner: { type: Boolean, value: false },
      
      // 空状态配置
      emptyText: { type: String, value: '暂无数据或内容' },
      emptyIcon: { type: String, value: '/images/empty-placeholder.png' }, // 假定您有 placeholder 图片
      showAction: { type: Boolean, value: false },
      actionText: { type: String, value: '立即创建' }
  },
  methods: {
      triggerAction() {
          // 触发自定义事件，让父组件处理点击逻辑
          this.triggerEvent('actiontap');
      }
  }
});