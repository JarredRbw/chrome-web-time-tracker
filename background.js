// 后台脚本 - 监听标签页变化和存储数据
let currentTab = null;
let startTime = null;
let isActive = true;

// 监听标签页激活事件
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  await handleTabChange(activeInfo.tabId);
});

// 监听标签页更新事件
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    await handleTabChange(tabId);
  }
});

// 监听窗口焦点变化
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    // 窗口失去焦点
    isActive = false;
    await saveTimeData();
  } else {
    // 窗口获得焦点
    isActive = true;
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs[0]) {
      await handleTabChange(tabs[0].id);
    }
  }
});

// 处理标签页变化
async function handleTabChange(tabId) {
  try {
    // 保存当前标签页的时间
    if (currentTab && startTime && isActive) {
      await saveTimeData();
    }

    // 获取新标签页信息
    const tab = await chrome.tabs.get(tabId);
    
    // 检查是否是有效URL
    if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
      currentTab = {
        id: tabId,
        url: tab.url,
        title: tab.title || '未知页面'
      };
      startTime = Date.now();
    } else {
      currentTab = null;
      startTime = null;
    }
  } catch (error) {
    console.error('处理标签页变化时出错:', error);
  }
}

// 保存时间数据
async function saveTimeData() {
  if (!currentTab || !startTime) return;

  const endTime = Date.now();
  const timeSpent = endTime - startTime;
  
  if (timeSpent < 1000) return; // 忽略少于1秒的访问

  const today = new Date().toDateString();
  const domain = new URL(currentTab.url).hostname;
  
  try {
    // 获取现有数据
    const result = await chrome.storage.local.get(['timeData']);
    const timeData = result.timeData || {};
    
    // 初始化今天的数据
    if (!timeData[today]) {
      timeData[today] = {};
    }
    
    // 初始化域名数据
    if (!timeData[today][domain]) {
      timeData[today][domain] = {
        totalTime: 0,
        visits: 0,
        pages: {}
      };
    }
    
    // 更新数据
    timeData[today][domain].totalTime += timeSpent;
    timeData[today][domain].visits += 1;
    
    // 记录具体页面
    const pageKey = `${currentTab.title} (${currentTab.url})`;
    if (!timeData[today][domain].pages[pageKey]) {
      timeData[today][domain].pages[pageKey] = {
        time: 0,
        visits: 0
      };
    }
    timeData[today][domain].pages[pageKey].time += timeSpent;
    timeData[today][domain].pages[pageKey].visits += 1;
    
    // 保存数据
    await chrome.storage.local.set({ timeData });
    
    console.log(`保存时间数据: ${domain} - ${formatTime(timeSpent)}`);
  } catch (error) {
    console.error('保存时间数据时出错:', error);
  }
}

// 格式化时间
function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}小时${minutes % 60}分钟`;
  } else if (minutes > 0) {
    return `${minutes}分钟${seconds % 60}秒`;
  } else {
    return `${seconds}秒`;
  }
}

// 页面卸载时保存数据
chrome.runtime.onSuspend.addListener(async () => {
  if (currentTab && startTime && isActive) {
    await saveTimeData();
  }
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getCurrentTime') {
    if (currentTab && startTime && isActive) {
      const currentTime = Date.now() - startTime;
      sendResponse({ time: currentTime });
    } else {
      sendResponse({ time: 0 });
    }
  }
});
