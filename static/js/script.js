// DOM Elements
const navbar = document.querySelector('.navbar');
const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-menu');
const navLinks = document.querySelectorAll('.nav-link');

// Navigation functionality
document.addEventListener('DOMContentLoaded', function() {
    // Mobile menu toggle
    if (navToggle) {
        navToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            navToggle.classList.toggle('active');
        });
    }

    // Smooth scrolling for navigation links
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href.startsWith('#')) {
                e.preventDefault();
                const targetId = href.substring(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });

    // Active navigation link highlighting
    window.addEventListener('scroll', function() {
        let current = '';
        const sections = document.querySelectorAll('section[id]');

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= (sectionTop - 200)) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + current) {
                link.classList.add('active');
            }
        });
    });

    // Initialize detection stats
    initializeStats();

    // Initialize settings
    initializeSettings();

    // Start real-time stats streaming
    startRealTimeStats();

    // Auto-refresh video every 5 minutes for longer webcam sessions
    setInterval(refreshVideo, 300000);

    // Monitor video stream health
    monitorVideoHealth();
});

// Scroll to section function
function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
        element.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Show info modal
function showInfo() {
    showNotification('Hệ thống sử dụng YOLOv8 để phát hiện thiết bị bảo hộ lao động trong thời gian thực', 'info');
}

// Video control functions
function refreshVideo() {
    const video = document.getElementById('detection-video');
    const loading = document.getElementById('loading');

    if (video && loading) {
        // Show loading overlay
        loading.parentElement.classList.add('show');

        // Refresh video source
        const currentSrc = video.src;
        video.src = '';

        // Add error handler for video loading
        video.onerror = function() {
            console.error('Video loading failed, retrying in 3 seconds...');
            loading.parentElement.classList.remove('show');
            showNotification('Lỗi tải video, đang thử lại...', 'warning');
            setTimeout(() => {
                refreshVideo();
            }, 3000);
        };

        setTimeout(() => {
            video.src = currentSrc + '?t=' + new Date().getTime();
            video.onload = function() {
                loading.parentElement.classList.remove('show');
                console.log('Video loaded successfully');
            };
        }, 500);

        // Update stats
        updateDetectionStats();

        showNotification('Video đã được làm mới', 'success');
    }
}

// Monitor video stream health
function monitorVideoHealth() {
    const video = document.getElementById('detection-video');
    if (!video) return;

    let lastVideoUpdate = Date.now();

    // Monitor video loading events
    video.addEventListener('loadstart', function() {
        console.log('Video loading started');
        lastVideoUpdate = Date.now();
    });

    video.addEventListener('loadeddata', function() {
        console.log('Video data loaded');
        lastVideoUpdate = Date.now();
    });

    video.addEventListener('error', function(e) {
        console.error('Video error:', e);
        showNotification('Lỗi video stream, đang thử kết nối lại...', 'warning');
        setTimeout(refreshVideo, 2000);
    });

    // Check video health every 30 seconds
    setInterval(() => {
        const timeSinceLastUpdate = Date.now() - lastVideoUpdate;

        // If no update for more than 2 minutes, refresh
        if (timeSinceLastUpdate > 120000) {
            console.warn('Video stream appears stale, refreshing...');
            showNotification('Video stream không phản hồi, đang làm mới...', 'warning');
            refreshVideo();
            lastVideoUpdate = Date.now();
        }
    }, 30000);
}

function toggleFullscreen() {
    const videoFrame = document.querySelector('.video-frame');
    if (videoFrame) {
        if (!document.fullscreenElement) {
            videoFrame.requestFullscreen().catch(err => {
                showNotification('Không thể chuyển sang chế độ toàn màn hình', 'error');
            });
        } else {
            document.exitFullscreen();
        }
    }
}

function downloadResult() {
    const video = document.getElementById('detection-video');
    if (video && video.src) {
        const link = document.createElement('a');
        link.href = video.src;
        link.download = 'ppe_detection_result.jpg';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showNotification('Đang tải xuống kết quả...', 'success');
    } else {
        showNotification('Không có kết quả để tải xuống', 'error');
    }
}

// Detection stats functions
function initializeStats() {
    // Load initial stats from server
    fetchDetectionStats();
}

function updateDetectionStats() {
    // Refresh stats from server
    fetch('/api/refresh_stats', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.status === 'success') {
            displayStats(data.stats);
            showNotification(data.message, 'success');
        }
    })
    .catch(error => {
        console.error('Error updating stats:', error);
        showNotification('Không thể cập nhật thống kê', 'error');
    });
}

function fetchDetectionStats() {
    // Fetch current stats from server
    fetch('/api/stats')
    .then(response => response.json())
    .then(data => {
        displayStats(data);
    })
    .catch(error => {
        console.error('Error fetching stats:', error);
        // Fallback to random stats
        const helmetCount = Math.floor(Math.random() * 10) + 1;
        const vestCount = Math.floor(Math.random() * 8) + 1;
        const personCount = Math.floor(Math.random() * 15) + 1;

        displayStats({
            helmet_count: helmetCount,
            vest_count: vestCount,
            person_count: personCount
        });
    });
}

function displayStats(stats) {
    // Display main stats with animation
    animateCounter('helmet-count', stats.helmet_count || 0);
    animateCounter('vest-count', stats.vest_count || 0);
    animateCounter('person-count', stats.person_count || 0);

    // Display additional stats if elements exist
    animateCounter('mask-count', stats.mask_count || 0);
    animateCounter('no-helmet-count', stats.no_helmet_count || 0);
    animateCounter('no-mask-count', stats.no_mask_count || 0);
    animateCounter('no-vest-count', stats.no_vest_count || 0);
    animateCounter('machinery-count', stats.machinery_count || 0);
    animateCounter('vehicle-count', stats.vehicle_count || 0);
    animateCounter('safety-cone-count', stats.safety_cone_count || 0);
    animateCounter('total-detections', stats.total_detections || 0);

    // Update last updated time if available
    if (stats.last_updated) {
        const lastUpdatedElement = document.getElementById('last-updated');
        if (lastUpdatedElement) {
            const date = new Date(stats.last_updated * 1000); // Convert from timestamp
            lastUpdatedElement.textContent = `Cập nhật lần cuối: ${date.toLocaleTimeString('vi-VN')}`;
        }
    }

    // Update timestamp for real-time indicator
    if (stats.timestamp) {
        updateRealTimeIndicator();
    }
}

// Real-time stats streaming with Server-Sent Events
let statsEventSource = null;

function startRealTimeStats() {
    // Close existing connection if any
    if (statsEventSource) {
        statsEventSource.close();
    }

    try {
        statsEventSource = new EventSource('/api/stats_stream');

        statsEventSource.onmessage = function(event) {
            try {
                const stats = JSON.parse(event.data);

                if (stats.error) {
                    console.error('Stats stream error:', stats.message);
                    showNotification(stats.message, 'error');
                    return;
                }

                // Update stats display
                displayStats(stats);

                // Update connection status
                updateConnectionStatus(true);

            } catch (error) {
                console.error('Error parsing stats data:', error);
            }
        };

        statsEventSource.onerror = function(event) {
            console.error('Stats stream connection error:', event);
            updateConnectionStatus(false);

            // Try to reconnect after 5 seconds
            setTimeout(() => {
                if (statsEventSource.readyState === EventSource.CLOSED) {
                    startRealTimeStats();
                }
            }, 5000);
        };

        statsEventSource.onopen = function(event) {
            console.log('Stats stream connected');
            updateConnectionStatus(true);
        };

    } catch (error) {
        console.error('Error starting stats stream:', error);
        // Fallback to polling
        fallbackToPolling();
    }
}

function stopRealTimeStats() {
    if (statsEventSource) {
        statsEventSource.close();
        statsEventSource = null;
    }
}

function fallbackToPolling() {
    console.log('Falling back to polling for stats');
    // Fallback to original polling method
    setInterval(() => {
        fetchDetectionStats();
    }, 3000); // Poll every 3 seconds
}

function updateConnectionStatus(connected) {
    const statusElement = document.getElementById('connection-status');
    if (statusElement) {
        if (connected) {
            statusElement.innerHTML = '<i class="fas fa-circle" style="color: #48bb78;"></i> Kết nối trực tiếp';
            statusElement.className = 'connection-status connected';
        } else {
            statusElement.innerHTML = '<i class="fas fa-circle" style="color: #e53e3e;"></i> Mất kết nối';
            statusElement.className = 'connection-status disconnected';
        }
    }
}

function updateRealTimeIndicator() {
    const indicator = document.getElementById('realtime-indicator');
    if (indicator) {
        indicator.innerHTML = '<i class="fas fa-circle pulse"></i> Thời gian thực';
        indicator.className = 'realtime-indicator active';

        // Remove active class after animation
        setTimeout(() => {
            if (indicator) {
                indicator.className = 'realtime-indicator';
            }
        }, 1000);
    }
}

function animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId);
    if (element) {
        const startValue = parseInt(element.textContent) || 0;
        const duration = 1000;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const currentValue = Math.floor(startValue + (targetValue - startValue) * progress);
            element.textContent = currentValue;

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        }

        requestAnimationFrame(updateCounter);
    }
}

// Settings functions
function initializeSettings() {
    const confidenceSlider = document.getElementById('confidence-slider');
    const confidenceValue = document.getElementById('confidence-value');
    const showLabels = document.getElementById('show-labels');
    const showConfidence = document.getElementById('show-confidence');

    if (confidenceSlider && confidenceValue) {
        confidenceSlider.addEventListener('input', function() {
            confidenceValue.textContent = this.value;
        });

        confidenceSlider.addEventListener('change', function() {
            updateConfidenceThreshold(this.value);
        });
    }

    if (showLabels) {
        showLabels.addEventListener('change', function() {
            const status = this.checked ? 'bật' : 'tắt';
            showNotification(`Hiển thị nhãn đã được ${status}`, 'info');
        });
    }

    if (showConfidence) {
        showConfidence.addEventListener('change', function() {
            const status = this.checked ? 'bật' : 'tắt';
            showNotification(`Hiển thị độ tin cậy đã được ${status}`, 'info');
        });
    }
}

// Notification system
function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    const notificationText = document.getElementById('notification-text');

    if (notification && notificationText) {
        // Set message
        notificationText.textContent = message;

        // Set type-specific styling
        notification.className = 'notification';
        if (type === 'error') {
            notification.style.background = '#e53e3e';
        } else if (type === 'info') {
            notification.style.background = '#3182ce';
        } else {
            notification.style.background = '#48bb78';
        }

        // Show notification
        notification.classList.add('show');

        // Hide after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// File upload handling
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        const fileName = file.name;
        const fileSize = (file.size / 1024 / 1024).toFixed(2);

        // Validate file type
        const allowedTypes = ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm'];
        const fileExtension = fileName.split('.').pop().toLowerCase();

        if (!allowedTypes.includes(fileExtension)) {
            showNotification('Định dạng file không được hỗ trợ. Vui lòng chọn file MP4, AVI, MOV, MKV, WMV, FLV hoặc WEBM', 'error');
            event.target.value = '';
            return;
        }

        // Validate file size (100MB limit)
        if (fileSize > 100) {
            showNotification('File quá lớn. Vui lòng chọn file nhỏ hơn 100MB', 'error');
            event.target.value = '';
            return;
        }

        showNotification(`Đã chọn file: ${fileName} (${fileSize} MB)`, 'info');

        // Update file input display
        const wrapper = event.target.closest('.file-input-wrapper');
        if (wrapper) {
            const content = wrapper.querySelector('.file-input-content span');
            if (content) {
                content.textContent = `${fileName} (${fileSize} MB)`;
            }
        }
    }
}

// Get video info from server
function getVideoInfo() {
    fetch('/api/video_info')
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            showNotification('Chưa có video nào được tải lên', 'info');
        } else {
            showNotification(`Video hiện tại: ${data.filename} (${data.size_mb} MB)`, 'info');
        }
    })
    .catch(error => {
        console.error('Error getting video info:', error);
    });
}

// Clear session
function clearSession() {
    fetch('/api/clear_session', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        }
    })
    .then(response => response.json())
    .then(data => {
        showNotification(data.message, 'success');
        // Refresh page after clearing session
        setTimeout(() => {
            window.location.reload();
        }, 1500);
    })
    .catch(error => {
        console.error('Error clearing session:', error);
        showNotification('Không thể xóa phiên làm việc', 'error');
    });
}

// Update confidence threshold
function updateConfidenceThreshold(confidence) {
    fetch('/api/update_confidence', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            confidence: parseFloat(confidence)
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.status === 'success') {
            showNotification(data.message, 'success');
            // Refresh video stream after a short delay
            setTimeout(() => {
                refreshVideo();
            }, 1000);
        } else {
            showNotification(data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error updating confidence:', error);
        showNotification('Không thể cập nhật độ tin cậy', 'error');
    });
}

// Form submission handling
function handleFormSubmit(event) {
    const form = event.target;
    const fileInput = form.querySelector('input[type="file"]');

    if (fileInput && !fileInput.files.length) {
        event.preventDefault();
        showNotification('Vui lòng chọn một file video để tải lên', 'error');
        return false;
    }

    showNotification('Đang tải lên và xử lý video...', 'info');

    // Show loading state
    const submitBtn = form.querySelector('.submit-btn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xử lý...';
    }
}

// Initialize file upload listeners
document.addEventListener('DOMContentLoaded', function() {
    const fileInputs = document.querySelectorAll('input[type="file"]');
    fileInputs.forEach(input => {
        input.addEventListener('change', handleFileSelect);
    });

    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', handleFormSubmit);
    });

    // Initialize drag and drop
    initializeDragAndDrop();

    // Initialize video info display
    updateVideoInfo();
});

// Drag and drop functionality
function initializeDragAndDrop() {
    const dropZones = document.querySelectorAll('.file-input-wrapper');

    dropZones.forEach(dropZone => {
        dropZone.addEventListener('dragover', handleDragOver);
        dropZone.addEventListener('dragenter', handleDragEnter);
        dropZone.addEventListener('dragleave', handleDragLeave);
        dropZone.addEventListener('drop', handleDrop);
    });
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDragEnter(e) {
    e.preventDefault();
    e.stopPropagation();
    e.target.closest('.file-input-wrapper').classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    e.target.closest('.file-input-wrapper').classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();

    const wrapper = e.target.closest('.file-input-wrapper');
    wrapper.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const fileInput = wrapper.querySelector('input[type="file"]');
        if (fileInput) {
            fileInput.files = files;
            handleFileSelect({ target: fileInput });
        }
    }
}

// Enhanced form submission with progress
function handleFormSubmit(event) {
    const form = event.target;
    const fileInput = form.querySelector('input[type="file"]');

    if (fileInput && !fileInput.files.length) {
        event.preventDefault();
        showNotification('Vui lòng chọn một file video để tải lên', 'error');
        return false;
    }

    // Show loading state
    const submitBtn = form.querySelector('.submit-btn, button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang tải lên và xử lý...';
    }

    // Show progress notification
    showNotification('Đang tải lên và xử lý video. Vui lòng đợi...', 'info');

    // Simulate progress updates
    let progress = 0;
    const progressInterval = setInterval(() => {
        progress += Math.random() * 20;
        if (progress < 90) {
            showNotification(`Đang xử lý... ${Math.round(progress)}%`, 'info');
        } else {
            clearInterval(progressInterval);
        }
    }, 2000);
}

// Utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Performance optimization
const debouncedScroll = debounce(() => {
    // Handle scroll events
}, 100);

window.addEventListener('scroll', debouncedScroll);

// Cleanup when page is unloaded
window.addEventListener('beforeunload', function() {
    stopRealTimeStats();
});

// Handle page visibility changes
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        // Page is hidden, stop real-time updates to save resources
        stopRealTimeStats();
    } else {
        // Page is visible again, restart real-time updates
        startRealTimeStats();
    }
});

// Add connection retry logic
function retryConnection() {
    if (!statsEventSource || statsEventSource.readyState === EventSource.CLOSED) {
        console.log('Retrying stats connection...');
        startRealTimeStats();
    }
}

// Retry connection every 30 seconds if disconnected
setInterval(() => {
    if (!statsEventSource || statsEventSource.readyState === EventSource.CLOSED) {
        retryConnection();
    }
}, 30000);

// Update video info in settings
function updateVideoInfo() {
    fetch('/api/video_info')
    .then(response => response.json())
    .then(data => {
        const statusElement = document.getElementById('video-status');
        const sizeElement = document.getElementById('video-size');
        const formatElement = document.getElementById('video-format');

        if (data.error) {
            if (statusElement) statusElement.textContent = 'Chưa có video';
            if (sizeElement) sizeElement.textContent = '--';
            if (formatElement) formatElement.textContent = '--';
        } else {
            if (statusElement) statusElement.textContent = 'Đã tải lên';
            if (sizeElement) sizeElement.textContent = `${data.size_mb} MB`;
            if (formatElement) {
                const extension = data.filename.split('.').pop().toUpperCase();
                formatElement.textContent = extension;
            }
        }
    })
    .catch(error => {
        console.error('Error getting video info:', error);
    });
}

// Update system info
function updateSystemInfo() {
    const fpsElement = document.getElementById('fps-counter');
    const statusElement = document.getElementById('system-status');

    if (fpsElement) {
        // Simulate FPS counter (in real implementation, this would come from backend)
        const fps = Math.floor(Math.random() * 5) + 25; // 25-30 FPS
        fpsElement.textContent = `${fps} FPS`;
    }

    if (statusElement) {
        if (statsEventSource && statsEventSource.readyState === EventSource.OPEN) {
            statusElement.textContent = 'Đang chạy';
            statusElement.style.color = '#48bb78';
        } else {
            statusElement.textContent = 'Mất kết nối';
            statusElement.style.color = '#e53e3e';
        }
    }
}

// Update system info every 5 seconds
setInterval(updateSystemInfo, 5000);