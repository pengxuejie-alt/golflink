// utils/supabase.js
// Supabase 配置
const SUPABASE_URL = 'https://ncectaebvejbujbwcgsm.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jZWN0YWVidmVqYnVqYndjZ3NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzMzk3MjQsImV4cCI6MjA4MDkxNTcyNH0.A6USz09_WWEYyXlwgLovej0Z951Y0afLNj54hlSMMTE'

// Supabase 客户端
let supabaseClient = null

// 初始化 Supabase
function initSupabase() {
  if (supabaseClient) return supabaseClient
  
  try {
    // 在微信小程序中使用 fetch
    supabaseClient = {
      from(table) {
        return {
          // 查询
          select(columns = '*') {
            return this._request('GET', { select: columns })
          },
          
          // 插入
          insert(data) {
            return this._request('POST', null, data)
          },
          
          // 更新
          update(data) {
            return this._request('PATCH', null, data)
          },
          
          // 删除
          delete() {
            return this._request('DELETE')
          },
          
          // 等于条件
          eq(column, value) {
            this._params = this._params || {}
            this._params[column] = value
            return this
          },
          
          // 排序
          order(column, { ascending = true } = {}) {
            this._order = { column, ascending }
            return this
          },
          
          // 单条记录
          single() {
            this._single = true
            return this
          },
          
          // 内部请求方法
          async _request(method, params = {}, data = null) {
            const url = new URL(`${SUPABASE_URL}/rest/v1/${table}`)
            
            // 添加查询参数
            if (params?.select) {
              url.searchParams.set('select', params.select)
            }
            
            if (this._params) {
              Object.entries(this._params).forEach(([key, value]) => {
                url.searchParams.set(key, `eq.${value}`)
              })
            }
            
            if (this._order) {
              url.searchParams.set('order', `${this._order.column}.${this._order.ascending ? 'asc' : 'desc'}`)
            }
            
            const headers = {
              'apikey': SUPABASE_ANON_KEY,
              'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
              'Prefer': 'return=representation'
            }
            
            if (this._single) {
              headers['Prefer'] = 'return=representation,plurality=singular'
            }
            
            try {
              console.log(`[Supabase] ${method} ${url.pathname}${url.search}`)
              
              const response = await fetch(url, {
                method,
                headers,
                body: data ? JSON.stringify(data) : null
              })
              
              console.log(`[Supabase] ${method} ${url.pathname} ${response.status}`)
              
              if (!response.ok) {
                const errorText = await response.text()
                return { 
                  error: { 
                    message: `HTTP ${response.status}: ${errorText}`,
                    code: response.status
                  },
                  data: null
                }
              }
              
              const result = await response.json()
              return { error: null, data: result }
              
            } catch (err) {
              console.error(`[Supabase] ${method} ${url.pathname} 请求失败:`, err)
              return { 
                error: { 
                  message: err.message || '网络请求失败',
                  code: 'NETWORK_ERROR'
                },
                data: null
              }
            }
          }
        }
      }
    }
    
    return supabaseClient
    
  } catch (err) {
    console.error('初始化Supabase失败:', err)
    return null
  }
}

// 导出初始化后的实例
export const supabase = initSupabase()