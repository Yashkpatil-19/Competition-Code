// Global variables
let socket;
let aircraftData = [];
let searchOperations = [];
let selectedAircraft = null;

// DOM elements
const cursor = document.getElementById('cursor');
const cursorFollower = document.getElementById('cursorFollower');
const particles = document.getElementById('particles');
const aircraftForm = document.getElementById('aircraftForm');
const aircraftList = document.getElementById('aircraftList');
const operationsList = document.getElementById('operationsList');
const mapContainer = document.getElementById('mapContainer');
const modal = document.getElementById('aircraftModal');
const modalClose = document.getElementById('modalClose');
const loadingOverlay = document.getElementById('loadingOverlay');

// Custom Cursor Effect
function initCustomCursor() {
    document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
        
        cursorFollower.style.left = e.clientX + 'px';
        cursorFollower.style.top = e.clientY + 'px';
    });

    // Add hover effects to interactive elements
    const interactiveElements = document.querySelectorAll('button, input, .aircraft-card, .operation-card, .interactive-text');
    
    interactiveElements.forEach(element => {
        element.addEventListener('mouseenter', () => {
            cursor.classList.add('hover');
            cursorFollower.classList.add('hover');
        });
        
        element.addEventListener('mouseleave', () => {
            cursor.classList.remove('hover');
            cursorFollower.classList.remove('hover');
        });
    });
}

// Particle System
function initParticleSystem() {
    function createParticle() {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (Math.random() * 3 + 3) + 's';
        particle.style.animationDelay = Math.random() * 2 + 's';
        
        particles.appendChild(particle);
        
        // Remove particle after animation
        setTimeout(() => {
            if (particle.parentNode) {
                particle.parentNode.removeChild(particle);
            }
        }, 6000);
    }
    
    // Create particles periodically
    setInterval(createParticle, 200);
}

// Interactive Reveal Mechanism
function initInteractiveReveal() {
    const interactiveTexts = document.querySelectorAll('.interactive-text');
    
    interactiveTexts.forEach(text => {
        text.addEventListener('mouseenter', () => {
            const originalText = text.textContent;
            const dataText = text.getAttribute('data-text');
            
            if (dataText) {
                text.textContent = dataText;
                text.style.color = 'var(--accent-color)';
            }
        });
        
        text.addEventListener('mouseleave', () => {
            const originalText = text.textContent;
            text.style.color = '';
        });
    });
    
    // Add reveal animations to sections
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, observerOptions);
    
    document.querySelectorAll('section').forEach(section => {
        observer.observe(section);
    });
}

// WebSocket Connection
function initWebSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Connected to server');
        updateConnectionStatus(true);
    });
    
    socket.on('disconnect', () => {
        console.log('Disconnected from server');
        updateConnectionStatus(false);
    });
    
    socket.on('initialData', (data) => {
        aircraftData = data.aircraft || [];
        searchOperations = data.operations || [];
        updateUI();
    });
    
    socket.on('aircraftAdded', (aircraft) => {
        aircraftData.push(aircraft);
        updateUI();
        showNotification('New aircraft case added', 'success');
    });
    
    socket.on('aircraftUpdated', (aircraft) => {
        const index = aircraftData.findIndex(a => a.id === aircraft.id);
        if (index !== -1) {
            aircraftData[index] = aircraft;
            updateUI();
        }
    });
    
    socket.on('aircraftDeleted', (aircraftId) => {
        aircraftData = aircraftData.filter(a => a.id !== aircraftId);
        updateUI();
        showNotification('Aircraft case removed', 'info');
    });
    
    socket.on('searchOperationAdded', (operation) => {
        searchOperations.push(operation);
        updateUI();
        showNotification('New search operation started', 'success');
    });
    
    socket.on('searchProgressUpdated', (data) => {
        const operation = searchOperations.find(op => op.id === data.operationId);
        if (operation) {
            operation.progress = data.progress;
            updateUI();
        }
    });
}

// Update connection status
function updateConnectionStatus(connected) {
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.querySelector('.status-text');
    
    if (connected) {
        statusDot.style.background = 'var(--success-color)';
        statusText.textContent = 'Connected';
    } else {
        statusDot.style.background = 'var(--secondary-color)';
        statusText.textContent = 'Disconnected';
    }
}

// Form handling
function initFormHandling() {
    aircraftForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(aircraftForm);
        const aircraftData = Object.fromEntries(formData.entries());
        
        showLoading(true);
        
        try {
            const response = await fetch('/api/aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(aircraftData)
            });
            
            if (response.ok) {
                const result = await response.json();
                showNotification('Aircraft case created successfully', 'success');
                aircraftForm.reset();
            } else {
                const error = await response.json();
                showNotification(error.error || 'Failed to create aircraft case', 'error');
            }
        } catch (error) {
            showNotification('Network error occurred', 'error');
        } finally {
            showLoading(false);
        }
    });
}

// Update UI
function updateUI() {
    updateStats();
    renderAircraftList();
    renderOperationsList();
}

// Update statistics
function updateStats() {
    document.getElementById('activeAircraft').textContent = aircraftData.length;
    document.getElementById('searchOperations').textContent = searchOperations.length;
    
    // Calculate success rate based on found aircraft
    const foundAircraft = aircraftData.filter(a => a.status === 'found').length;
    const totalAircraft = aircraftData.length;
    const successRate = totalAircraft > 0 ? Math.round((foundAircraft / totalAircraft) * 100) : 98;
    document.getElementById('successRate').textContent = successRate + '%';
}

// Render aircraft list
function renderAircraftList() {
    aircraftList.innerHTML = '';
    
    if (aircraftData.length === 0) {
        aircraftList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✈️</div>
                <p>No aircraft cases reported yet</p>
            </div>
        `;
        return;
    }
    
    aircraftData.forEach(aircraft => {
        const card = createAircraftCard(aircraft);
        aircraftList.appendChild(card);
    });
}

// Create aircraft card
function createAircraftCard(aircraft) {
    const card = document.createElement('div');
    card.className = 'aircraft-card fade-in';
    
    const probability = Math.round(aircraft.crashArea.probability * 100);
    const priority = Math.round(aircraft.crashArea.priority * 100);
    
    card.innerHTML = `
        <div class="aircraft-header">
            <span class="flight-number">${aircraft.flightNumber}</span>
            <span class="status-badge ${aircraft.status}">${aircraft.status}</span>
        </div>
        <div class="aircraft-details">
            <div class="detail-item">
                <span class="detail-label">Last Position:</span>
                <span class="detail-value">${aircraft.lastLat.toFixed(4)}, ${aircraft.lastLon.toFixed(4)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Altitude:</span>
                <span class="detail-value">${aircraft.altitude} ft</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Speed:</span>
                <span class="detail-value">${aircraft.speed} knots</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Time Since Contact:</span>
                <span class="detail-value">${formatTime(aircraft.timeSinceContact)}</span>
            </div>
        </div>
        <div class="probability-bar">
            <div class="probability-label">
                <span>Crash Probability</span>
                <span>${probability}%</span>
            </div>
            <div class="probability-track">
                <div class="probability-fill" style="width: ${probability}%"></div>
            </div>
        </div>
    `;
    
    card.addEventListener('click', () => {
        selectAircraft(aircraft);
    });
    
    return card;
}

// Render operations list
function renderOperationsList() {
    operationsList.innerHTML = '';
    
    if (searchOperations.length === 0) {
        operationsList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🚁</div>
                <p>No search operations active</p>
            </div>
        `;
        return;
    }
    
    searchOperations.forEach(operation => {
        const card = createOperationCard(operation);
        operationsList.appendChild(card);
    });
}

// Create operation card
function createOperationCard(operation) {
    const card = document.createElement('div');
    card.className = 'operation-card fade-in';
    
    const aircraft = aircraftData.find(a => a.id === operation.aircraftId);
    const aircraftName = aircraft ? aircraft.flightNumber : 'Unknown';
    
    card.innerHTML = `
        <div class="operation-header">
            <span class="operation-id">${aircraftName}</span>
            <span class="operation-status">${operation.status}</span>
        </div>
        <div class="operation-details">
            <p><strong>Team Size:</strong> ${operation.teamSize} people</p>
            <p><strong>Equipment:</strong> ${operation.equipment.join(', ') || 'Standard equipment'}</p>
            <p><strong>Started:</strong> ${formatDateTime(operation.startTime)}</p>
        </div>
        <div class="progress-container">
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${operation.progress}%"></div>
            </div>
            <div class="progress-text">${operation.progress}% Complete</div>
        </div>
    `;
    
    return card;
}

// Select aircraft for map view
function selectAircraft(aircraft) {
    selectedAircraft = aircraft;
    showAircraftDetails(aircraft);
    updateMapView(aircraft);
}

// Show aircraft details in modal
function showAircraftDetails(aircraft) {
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    modalTitle.textContent = `Aircraft ${aircraft.flightNumber} Details`;
    
    const probability = Math.round(aircraft.crashArea.probability * 100);
    const priority = Math.round(aircraft.crashArea.priority * 100);
    
    modalBody.innerHTML = `
        <div class="detail-grid">
            <div class="detail-section">
                <h4>Flight Information</h4>
                <p><strong>Flight Number:</strong> ${aircraft.flightNumber}</p>
                <p><strong>Status:</strong> ${aircraft.status}</p>
                <p><strong>Last Contact:</strong> ${formatDateTime(aircraft.timestamp)}</p>
            </div>
            
            <div class="detail-section">
                <h4>Last Known Position</h4>
                <p><strong>Latitude:</strong> ${aircraft.lastLat.toFixed(6)}°</p>
                <p><strong>Longitude:</strong> ${aircraft.lastLon.toFixed(6)}°</p>
                <p><strong>Altitude:</strong> ${aircraft.altitude} ft</p>
                <p><strong>Speed:</strong> ${aircraft.speed} knots</p>
                <p><strong>Heading:</strong> ${aircraft.heading}°</p>
            </div>
            
            <div class="detail-section">
                <h4>Search Analysis</h4>
                <p><strong>Crash Probability:</strong> ${probability}%</p>
                <p><strong>Search Priority:</strong> ${priority}%</p>
                <p><strong>Search Radius:</strong> ${aircraft.crashArea.radius.toFixed(1)} km</p>
                <p><strong>Time Since Contact:</strong> ${formatTime(aircraft.timeSinceContact)}</p>
            </div>
        </div>
        
        <div class="action-buttons">
            <button class="btn btn-primary" onclick="startSearchOperation('${aircraft.id}')">
                Start Search Operation
            </button>
            <button class="btn btn-secondary" onclick="updateAircraftStatus('${aircraft.id}', 'found')">
                Mark as Found
            </button>
        </div>
    `;
    
    modal.classList.add('active');
}

// Update map view
function updateMapView(aircraft) {
    if (!aircraft) return;
    
    const searchArea = aircraft.crashArea.searchArea;
    const center = aircraft.crashArea.center;
    
    // Create a simple map visualization using SVG
    const svg = `
        <svg width="100%" height="100%" viewBox="0 0 400 300">
            <defs>
                <radialGradient id="searchGradient" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" style="stop-color:rgba(220, 38, 38, 0.8)"/>
                    <stop offset="70%" style="stop-color:rgba(220, 38, 38, 0.3)"/>
                    <stop offset="100%" style="stop-color:rgba(220, 38, 38, 0.1)"/>
                </radialGradient>
            </defs>
            
            <!-- Background grid -->
            <g stroke="#334155" stroke-width="1" opacity="0.3">
                ${generateGrid()}
            </g>
            
            <!-- Search area -->
            <polygon points="${searchArea.map(point => 
                `${200 + (point.lon - center.lon) * 1000}, ${150 - (point.lat - center.lat) * 1000}`
            ).join(' ')}" 
            fill="url(#searchGradient)" stroke="#dc2626" stroke-width="2"/>
            
            <!-- Aircraft position -->
            <circle cx="200" cy="150" r="6" fill="#2563eb" stroke="white" stroke-width="2"/>
            <text x="200" y="170" text-anchor="middle" fill="#f8fafc" font-size="12">Aircraft Position</text>
            
            <!-- Search radius indicator -->
            <circle cx="200" cy="150" r="${aircraft.crashArea.radius * 10}" 
                    fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5,5"/>
            
            <!-- Legend -->
            <g transform="translate(20, 20)">
                <rect width="15" height="15" fill="url(#searchGradient)"/>
                <text x="25" y="12" fill="#f8fafc" font-size="12">Search Area</text>
                
                <circle cx="7.5" cy="35" r="4" fill="#2563eb"/>
                <text x="25" y="40" fill="#f8fafc" font-size="12">Aircraft Position</text>
                
                <circle cx="7.5" cy="55" r="4" fill="none" stroke="#f59e0b" stroke-width="2"/>
                <text x="25" y="60" fill="#f8fafc" font-size="12">Search Radius</text>
            </g>
        </svg>
    `;
    
    mapContainer.innerHTML = svg;
}

// Generate grid for map
function generateGrid() {
    let grid = '';
    for (let i = 0; i <= 400; i += 40) {
        grid += `<line x1="${i}" y1="0" x2="${i}" y2="300"/>`;
        grid += `<line x1="0" y1="${i}" x2="400" y2="${i}"/>`;
    }
    return grid;
}

// Start search operation
async function startSearchOperation(aircraftId) {
    const operation = {
        aircraftId,
        searchArea: 'Primary search area',
        teamSize: 4,
        equipment: ['GPS', 'Radio', 'First Aid Kit']
    };
    
    try {
        const response = await fetch('/api/search-operations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(operation)
        });
        
        if (response.ok) {
            showNotification('Search operation started', 'success');
            modal.classList.remove('active');
        } else {
            showNotification('Failed to start search operation', 'error');
        }
    } catch (error) {
        showNotification('Network error occurred', 'error');
    }
}

// Update aircraft status
async function updateAircraftStatus(aircraftId, status) {
    try {
        const response = await fetch(`/api/aircraft/${aircraftId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            showNotification(`Aircraft marked as ${status}`, 'success');
            modal.classList.remove('active');
        } else {
            showNotification('Failed to update aircraft status', 'error');
        }
    } catch (error) {
        showNotification('Network error occurred', 'error');
    }
}

// Utility functions
function formatTime(seconds) {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return `${Math.floor(seconds / 86400)}d`;
}

function formatDateTime(isoString) {
    return new Date(isoString).toLocaleString();
}

function showLoading(show) {
    if (show) {
        loadingOverlay.classList.add('active');
    } else {
        loadingOverlay.classList.remove('active');
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type} fade-in`;
    notification.textContent = message;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
    `;
    
    // Set background color based on type
    const colors = {
        success: '#16a34a',
        error: '#dc2626',
        info: '#2563eb',
        warning: '#f59e0b'
    };
    notification.style.background = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Modal handling
function initModalHandling() {
    modalClose.addEventListener('click', () => {
        modal.classList.remove('active');
    });
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            modal.classList.remove('active');
        }
    });
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initCustomCursor();
    initParticleSystem();
    initInteractiveReveal();
    initWebSocket();
    initFormHandling();
    initModalHandling();
    
    // Add some sample data for demonstration
    setTimeout(() => {
        if (aircraftData.length === 0) {
            // Add a sample aircraft case
            const sampleAircraft = {
                flightNumber: 'AC123',
                lastLat: 40.7128,
                lastLon: -74.0060,
                altitude: 35000,
                speed: 450,
                heading: 270,
                timeSinceContact: 1800
            };
            
            // Simulate form submission
            fetch('/api/aircraft', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(sampleAircraft)
            });
        }
    }, 2000);
});

// Add CSS for additional elements
const additionalStyles = `
    .empty-state {
        text-align: center;
        padding: 40px 20px;
        color: var(--text-muted);
    }
    
    .empty-icon {
        font-size: 3rem;
        margin-bottom: 16px;
        opacity: 0.5;
    }
    
    .detail-grid {
        display: grid;
        gap: 24px;
        margin-bottom: 24px;
    }
    
    .detail-section h4 {
        color: var(--text-primary);
        margin-bottom: 12px;
        font-size: 1rem;
    }
    
    .detail-section p {
        margin-bottom: 8px;
        color: var(--text-secondary);
    }
    
    .action-buttons {
        display: flex;
        gap: 12px;
        justify-content: flex-end;
    }
    
    .btn {
        padding: 10px 20px;
        border: none;
        border-radius: 8px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.3s ease;
    }
    
    .btn-primary {
        background: var(--gradient-primary);
        color: white;
    }
    
    .btn-secondary {
        background: var(--surface-light);
        color: var(--text-primary);
        border: 1px solid var(--border);
    }
    
    .btn:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow);
    }
    
    .operation-details p {
        margin-bottom: 8px;
        color: var(--text-secondary);
        font-size: 0.875rem;
    }
`;

// Inject additional styles
const styleSheet = document.createElement('style');
styleSheet.textContent = additionalStyles;
document.head.appendChild(styleSheet);
