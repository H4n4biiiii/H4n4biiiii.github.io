/* Hanabiiiii — chỉnh nội dung website ở đây. Không lưu API token ở file này. */
const SITE = {
  name: 'Hanabiiiii',
  nickname: 'Hanabiiiii',
  role: 'Information security student',
  bio: "Hi, I'm Lê Chí Sỹ (Hanabiiiii), currently an Information Security student at the Academy of Cryptography Techniques (KMA) and a member of KCSC. My primary focus is on Malware Analysis and Reverse Engineering, with a growing interest in Binary Exploitation and IoT Hacking.",
  interests: ['PWN', 'Reverse Engineering', 'Malware', 'Windows Internals', 'CTF', 'IOT Hacking'],
  achievements: [], // Ví dụ: 'Tên chứng chỉ — năm'
  projects: [], // Ví dụ: { title: 'My project', description: 'Mô tả', url: 'https://github.com/...' }
  contacts: [
    { label: 'Discord', url: 'https://discord.com/users/1421073974753886230' }
  ], // Ví dụ: { label: 'GitHub', url: 'https://github.com/...' }
  avatar: 'assets/ame-idle-v8.png',
  // enabled: bật/tắt app; desktop: hiện icon; startup: tự mở khi vào trang.
  // position: [x, y, width, height] trên desktop 1200×750 (tuỳ chọn).
  apps: {
    profile:  { label: 'Operator', desktop: true, startup: true, enabled: true, position: [320, 292, 330, 247] },
    about:    { label: 'About.txt', desktop: true, startup: false, enabled: true },
    writeups: { label: 'Writeups', desktop: true, startup: true, enabled: true, position: [320, 550, 330, 160] },
    research: { label: 'Research', desktop: true, startup: false, enabled: true },
    projects: { label: 'Projects', desktop: true, startup: false, enabled: true },
    ctf:      { label: 'CTF Logs', desktop: true, startup: false, enabled: true },
    terminal: { label: 'Terminal', desktop: true, startup: false, enabled: true },
    contact:  { label: 'zano', desktop: true, startup: true, enabled: true, position: [665, 385, 350, 325] },
    status:   { label: 'Task Mgr', desktop: true, startup: true, enabled: true, position: [665, 12, 350, 299] },
    calendar: { label: 'Calendar', desktop: true, startup: true, enabled: true },
    media: { label: 'Media', desktop: true, startup: true, enabled: true },
    notes: { label: 'Quick Notes', desktop: true, startup: false, enabled: true },
    social: { label: 'Social Feed', desktop: true, startup: false, enabled: true },
    credits: { label: 'Credits.exe', desktop: true, startup: false, enabled: true },
    settings: { label: 'Settings', desktop: true, startup: false, enabled: true },
    activities: { label: 'Activities', desktop: false, startup: false, enabled: true }
  },
  widgets: {
    autoMessages: true,
    messageInterval: 45, // seconds
    socialAuto: true,
    socialInterval: 25, // seconds
    socialCover: 'assets/social-preview.png', // optional; replace before publication
    alternateAvatar: 'assets/webcam.png',
    happyAvatar: 'assets/ame-happy-v8.png',
    streamAvatar: 'assets/stream-v8.png',
    transformFrames: ['assets/transform-1.png', 'assets/transform-2.png', 'assets/stream-v8.png'],
    taskMode: 'demo', // 'portfolio' = real site counts; 'demo' = fictional PC stats
    calendarLocale: 'en-US', // 'vi-VN' for Vietnamese
    notes: 'Today’s lab / research log…',
    mascot: true,
    sunsetSidebar: true,
    playlist: [ // Add your own licensed audio, e.g. { title: 'Track', artist: 'Artist', src: 'assets/music/track.mp3' }
    ]
  },
  jine: {
    title: 'zano',
    welcome: [
      'Chào mừng tới Hanabiiiii’s personal website! Đây là góc nghiên cứu an ninh mạng, CTF Writeups & Research.',
      'Mở cửa sổ Writeups để đọc bài, hoặc thả 1 sticker bên dưới để ping mình nhé ~'
    ],
    stickers: ['OK', 'GOOD', ':(', 'IDC', 'SORRY', "I’M DED", 'LOVE FOR...', 'THIS.'],
    stickerImages: true,
    idleMessages: ['Break time? Remember to save your notes ♡', 'What are you reversing today?', 'One more writeup, one more tiny victory.', 'The internet is a strange little place.'],
    reply: 'Ping received! ♡ Đây là chat mô phỏng, không gửi tin nhắn đến chủ website.'
  }
};
