export default {
  supabase: {
    url: 'https://ncectaebvejbujbwcgsm.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jZWN0YWVidmVqYnVqYndjZ3NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzMzk3MjQsImV4cCI6MjA4MDkxNTcyNH0.A6USz09_WWEYyXlwgLovej0Z951Y0afLNj54hlSMMTE'
  },
  
  app: {
    name: 'Golflink',
    version: '1.0.0'
  },
  
  // 游戏配置
  game: {
    types: [
      { id: 'stroke', name: '比杆赛', minPlayers: 1, maxPlayers: 4 },
      { id: 'match', name: '比洞赛', minPlayers: 2, maxPlayers: 2 },
      { id: '8421', name: '8421计分', minPlayers: 1, maxPlayers: 4 },
      { id: '3player', name: '斗地主(3人)', minPlayers: 3, maxPlayers: 3 },
      { id: 'las', name: '拉斯(4人)', minPlayers: 4, maxPlayers: 4 },
      { id: 'tiger', name: '打老虎', minPlayers: 2, maxPlayers: 4 }
    ],
    
    // 8421默认配置
    default8421: {
      albatross: 32,
      eagle: 16,
      birdie: 8,
      par: 4,
      bogey: 2,
      doubleBogey: 1
    }
  }
}