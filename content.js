// 内容脚本 - 监听页面可见性变化
let isPageVisible = true;
let lastVisibilityChange = Date.now();

// 监听页面可见性变化
document.addEventListener('visibilitychange', () => {
  const now = Date.now();
  
  if (document.hidden) {
    // 页面变为不可见
    isPageVisible = false;
    lastVisibilityChange = now;
    
    // 通知后台脚本页面不可见
    chrome.runtime.sendMessage({
      action: 'pageHidden',
      timestamp: now
    });
  } else {
    // 页面变为可见
    isPageVisible = true;
    lastVisibilityChange = now;
    
    // 通知后台脚本页面可见
    chrome.runtime.sendMessage({
      action: 'pageVisible',
      timestamp: now
    });
  }
});

// 监听页面卸载
window.addEventListener('beforeunload', () => {
  chrome.runtime.sendMessage({
    action: 'pageUnload',
    timestamp: Date.now()
  });
});

// 定期检查页面状态（每30秒）
setInterval(() => {
  if (isPageVisible && !document.hidden) {
    chrome.runtime.sendMessage({
      action: 'pageActive',
      timestamp: Date.now()
    });
  }
}, 30000);
