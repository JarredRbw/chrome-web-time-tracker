// 弹窗脚本 - 显示统计信息和处理用户交互
let currentTimeInterval = null;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    startCurrentTimeUpdate();
    
    // 绑定事件
    document.getElementById('refreshBtn').addEventListener('click', loadData);
    document.getElementById('clearBtn').addEventListener('click', clearData);
});

// 加载数据
async function loadData() {
    try {
        const result = await chrome.storage.local.get(['timeData']);
        const timeData = result.timeData || {};
        
        const today = new Date().toDateString();
        const todayData = timeData[today] || {};
        
        // 更新今日统计
        updateTodayStats(todayData);
        
        // 更新网站列表
        updateSitesList(todayData);
        
    } catch (error) {
        console.error('加载数据时出错:', error);
        showError('加载数据失败');
    }
}

// 更新今日统计
function updateTodayStats(todayData) {
    let totalTime = 0;
    let siteCount = 0;
    let visitCount = 0;
    
    Object.values(todayData).forEach(siteData => {
        totalTime += siteData.totalTime || 0;
        visitCount += siteData.visits || 0;
        siteCount++;
    });
    
    document.getElementById('totalTime').textContent = formatTime(totalTime);
    document.getElementById('siteCount').textContent = `${siteCount}个`;
    document.getElementById('visitCount').textContent = `${visitCount}次`;
}

// 更新网站列表
function updateSitesList(todayData) {
    const sitesList = document.getElementById('sitesList');
    
    if (Object.keys(todayData).length === 0) {
        sitesList.innerHTML = `
            <div class="empty-state">
                <div>今天还没有浏览记录</div>
                <div style="font-size: 12px; margin-top: 5px; opacity: 0.7;">开始浏览网页后数据会显示在这里</div>
            </div>
        `;
        return;
    }
    
    // 按时间排序
    const sortedSites = Object.entries(todayData)
        .sort(([,a], [,b]) => (b.totalTime || 0) - (a.totalTime || 0));
    
    sitesList.innerHTML = sortedSites.map(([domain, siteData]) => {
        const totalTime = siteData.totalTime || 0;
        const visits = siteData.visits || 0;
        const pages = Object.keys(siteData.pages || {}).length;
        
        return `
            <div class="site-item">
                <div class="site-info">
                    <div class="site-domain" title="${domain}">${domain}</div>
                    <div class="site-details">${visits}次访问 · ${pages}个页面</div>
                </div>
                <div class="site-time">${formatTime(totalTime)}</div>
            </div>
        `;
    }).join('');
}

// 开始更新当前时间
function startCurrentTimeUpdate() {
    updateCurrentTime();
    currentTimeInterval = setInterval(updateCurrentTime, 1000);
}

// 更新当前页面时间
async function updateCurrentTime() {
    try {
        const response = await chrome.runtime.sendMessage({ action: 'getCurrentTime' });
        const time = response?.time || 0;
        document.getElementById('currentTime').textContent = formatTime(time);
    } catch (error) {
        console.error('获取当前时间时出错:', error);
    }
}

// 清除数据
async function clearData() {
    if (confirm('确定要清除所有浏览时间数据吗？此操作不可恢复。')) {
        try {
            await chrome.storage.local.clear();
            loadData();
            showMessage('数据已清除');
        } catch (error) {
            console.error('清除数据时出错:', error);
            showError('清除数据失败');
        }
    }
}

// 格式化时间
function formatTime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${(minutes % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    } else if (minutes > 0) {
        return `${minutes.toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    } else {
        return `00:${seconds.toString().padStart(2, '0')}`;
    }
}

// 显示错误消息
function showError(message) {
    const sitesList = document.getElementById('sitesList');
    sitesList.innerHTML = `
        <div class="empty-state">
            <div style="color: #ff6b6b;">${message}</div>
        </div>
    `;
}

// 显示成功消息
function showMessage(message) {
    // 简单的消息提示，可以后续优化为更好的UI
    console.log(message);
}

// 页面卸载时清理定时器
window.addEventListener('beforeunload', () => {
    if (currentTimeInterval) {
        clearInterval(currentTimeInterval);
    }
});
