// ============ STATE ============
const state = {
    map: null,
    markers: [],
    farmers: [],
    searchCircle: null,
    currentLocation: null
};

// ============ INITIALIZATION ============
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    loadFarmers();
    setupEventListeners();
    getUserLocation();
});

// ============ MAP SETUP ============
function initMap() {
    // Default center: Kerala, India
    state.map = L.map('map').setView([10.52, 76.21], 9);
    
    // OSM Base Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(state.map);
    
    // Add click event to map for location pick
    state.map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        document.getElementById('searchLat').value = lat.toFixed(6);
        document.getElementById('searchLng').value = lng.toFixed(6);
        showToast('Location picked from map', 'info');
    });
}

// ============ LOAD FARMERS ============
async function loadFarmers() {
    try {
        const response = await fetch('http://localhost:3000/api/farmers');
        if (!response.ok) throw new Error('Failed to load farmers');
        
        state.farmers = await response.json();
        updateFarmerList();
        updateMapMarkers();
        updateStats();
    } catch (error) {
        console.error('Error loading farmers:', error);
        showToast('Failed to load farmers', 'error');
    }
}

// ============ UPDATE MAP MARKERS ============
function updateMapMarkers() {
    // Clear existing markers
    state.markers.forEach(marker => state.map.removeLayer(marker));
    state.markers = [];
    
    // Add new markers
    state.farmers.forEach(farmer => {
        const [lng, lat] = farmer.location.coordinates;
        
        // Custom icon
        const icon = L.divIcon({
            className: 'custom-marker',
            html: `<div style="background:#4a7c32;width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>`,
            iconSize: [16, 16],
            iconAnchor: [8, 8]
        });
        
        const marker = L.marker([lat, lng], { icon })
            .bindPopup(`
                <div style="padding:5px;min-width:150px;">
                    <strong style="font-size:16px;">${farmer.name}</strong><br>
                    Crop: ${farmer.cropType}<br>
                    Size: ${farmer.plotSize || 'N/A'} acres<br>
                    Phone: ${farmer.phone || 'N/A'}<br>
                    <small>Location: ${lat.toFixed(5)}, ${lng.toFixed(5)}</small>
                    <hr style="margin:8px 0;">
                    <div style="display:flex;gap:8px;justify-content:center;">
                        <button onclick="editFarmer('${farmer._id}')" style="padding:6px 16px;background:#ffc107;border:none;border-radius:4px;cursor:pointer;font-weight:600;color:#333;">
                            Edit
                        </button>
                        <button onclick="deleteFarmer('${farmer._id}')" style="padding:6px 16px;background:#dc3545;border:none;border-radius:4px;cursor:pointer;font-weight:600;color:white;">
                            Delete
                        </button>
                    </div>
                </div>
            `)
            .addTo(state.map);
        
        state.markers.push(marker);
    });
}

// ============ UPDATE FARMER LIST ============
function updateFarmerList() {
    const container = document.getElementById('farmerList');
    
    if (state.farmers.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">No farmers registered yet</p>';
        return;
    }
    
    container.innerHTML = state.farmers.map(farmer => {
        const [lng, lat] = farmer.location.coordinates;
        return `
            <div class="farmer-item" id="farmer-${farmer._id}">
                <div class="farmer-info">
                    <div class="name">${farmer.name}</div>
                    <div class="crop">Crop: ${farmer.cropType} ${farmer.plotSize ? '· ' + farmer.plotSize + ' acres' : ''}</div>
                    <div class="location-info">Location: ${lat.toFixed(5)}, ${lng.toFixed(5)}</div>
                </div>
                <div class="farmer-actions">
                    <button class="edit-btn" onclick="editFarmer('${farmer._id}')">Edit</button>
                    <button class="delete-btn" onclick="deleteFarmer('${farmer._id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// ============ UPDATE STATS ============
function updateStats() {
    document.getElementById('farmerCount').textContent = 'Farmers: ' + state.farmers.length;
}

// ============ GET USER LOCATION ============
function getUserLocation() {
    const statusEl = document.getElementById('locationStatus');
    
    if (!navigator.geolocation) {
        statusEl.className = 'location-status error';
        statusEl.textContent = 'Geolocation not supported';
        return;
    }
    
    statusEl.className = 'location-status loading';
    statusEl.textContent = 'Getting your location...';
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            state.currentLocation = { lat: latitude, lng: longitude };
            
            statusEl.className = 'location-status success';
            statusEl.textContent = 'Location: ' + latitude.toFixed(5) + ', ' + longitude.toFixed(5);
            
            // Center map on user location
            state.map.setView([latitude, longitude], 13);
            
            // Add a marker for user location
            L.marker([latitude, longitude], {
                icon: L.divIcon({
                    className: 'user-marker',
                    html: `<div style="background:#2196F3;width:16px;height:16px;border-radius:50%;border:2px solid white;box-shadow:0 0 0 4px rgba(33,150,243,0.3);"></div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                })
            }).addTo(state.map).bindPopup('Your Location');
            
            showToast('Location captured successfully!', 'success');
        },
        (error) => {
            statusEl.className = 'location-status error';
            statusEl.textContent = 'Error: ' + error.message;
            showToast('Could not get location: ' + error.message, 'error');
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

// ============ REGISTER FARMER ============
document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const cropType = document.getElementById('crop').value;
    const plotSize = parseFloat(document.getElementById('plotSize').value) || 1.0;
    
    // Check if we have location
    if (!state.currentLocation) {
        showToast('Please get GPS location first! Click "Get GPS"', 'error');
        return;
    }
    
    if (!name || !cropType) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    const body = {
        name,
        phone,
        cropType,
        plotSize,
        location: {
            type: 'Point',
            coordinates: [state.currentLocation.lng, state.currentLocation.lat]
        }
    };
    
    try {
        const btn = document.getElementById('registerBtn');
        btn.disabled = true;
        btn.textContent = 'Registering...';
        
        const response = await fetch('http://localhost:3000/api/farmers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Registration failed');
        }
        
        const farmer = await response.json();
        showToast(farmer.name + ' registered successfully!', 'success');
        
        // Reset form (keep location)
        document.getElementById('name').value = '';
        document.getElementById('phone').value = '';
        document.getElementById('crop').value = '';
        document.getElementById('plotSize').value = '';
        
        // Reload farmers
        await loadFarmers();
        
    } catch (error) {
        console.error('Registration error:', error);
        showToast('Registration failed: ' + error.message, 'error');
    } finally {
        const btn = document.getElementById('registerBtn');
        btn.disabled = false;
        btn.textContent = 'Register Farmer';
    }
});

// ============ GET GPS LOCATION BUTTON ============
document.getElementById('getLocationBtn').addEventListener('click', () => {
    getUserLocation();
});

// ============ EDIT FARMER ============
window.editFarmer = async function(id) {
    const farmer = state.farmers.find(f => f._id === id);
    if (!farmer) {
        showToast('Farmer not found', 'error');
        return;
    }
    
    // Create a prompt for editing
    const newCrop = prompt('Enter new crop type for ' + farmer.name + ':', farmer.cropType);
    if (newCrop === null) return; // User cancelled
    
    if (newCrop.trim() === '') {
        showToast('Crop type cannot be empty', 'error');
        return;
    }
    
    // Optional: Edit more fields
    const newPlotSize = prompt('Enter new plot size in acres (current: ' + farmer.plotSize + '):', farmer.plotSize);
    if (newPlotSize === null) return;
    
    const updateData = {
        cropType: newCrop.trim()
    };
    
    if (newPlotSize.trim() !== '' && !isNaN(parseFloat(newPlotSize))) {
        updateData.plotSize = parseFloat(newPlotSize);
    }
    
    try {
        const response = await fetch('http://localhost:3000/api/farmers/' + id, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Update failed');
        }
        
        showToast('Farmer updated successfully!', 'success');
        await loadFarmers();
        
    } catch (error) {
        console.error('Update error:', error);
        showToast('Failed to update: ' + error.message, 'error');
    }
};

// ============ DELETE FARMER ============
window.deleteFarmer = async function(id) {
    const farmer = state.farmers.find(f => f._id === id);
    if (!farmer) {
        showToast('Farmer not found', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to delete ' + farmer.name + '?')) {
        return;
    }
    
    try {
        const response = await fetch('http://localhost:3000/api/farmers/' + id, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Delete failed');
        }
        
        showToast(farmer.name + ' deleted successfully', 'info');
        await loadFarmers();
        
    } catch (error) {
        console.error('Delete error:', error);
        showToast('Failed to delete: ' + error.message, 'error');
    }
};

// ============ NEARBY SEARCH ============
document.getElementById('searchNearbyBtn').addEventListener('click', async () => {
    const lat = parseFloat(document.getElementById('searchLat').value);
    const lng = parseFloat(document.getElementById('searchLng').value);
    const km = parseFloat(document.getElementById('searchKm').value) || 5;
    
    if (!lat || !lng) {
        showToast('Please enter valid coordinates or use "My Location"', 'error');
        return;
    }
    
    await searchNearby(lat, lng, km);
});

document.getElementById('clearSearchBtn').addEventListener('click', () => {
    // Clear search results
    if (state.searchCircle) {
        state.map.removeLayer(state.searchCircle);
        state.searchCircle = null;
    }
    document.getElementById('searchLat').value = '';
    document.getElementById('searchLng').value = '';
    document.getElementById('searchKm').value = '5';
    
    // Reload all farmers
    loadFarmers();
    showToast('Cleared search filter', 'info');
});

document.getElementById('useMyLocationBtn').addEventListener('click', () => {
    if (state.currentLocation) {
        document.getElementById('searchLat').value = state.currentLocation.lat.toFixed(6);
        document.getElementById('searchLng').value = state.currentLocation.lng.toFixed(6);
        showToast('Using your current location', 'success');
    } else {
        getUserLocation();
        setTimeout(() => {
            if (state.currentLocation) {
                document.getElementById('searchLat').value = state.currentLocation.lat.toFixed(6);
                document.getElementById('searchLng').value = state.currentLocation.lng.toFixed(6);
            }
        }, 1000);
    }
});

async function searchNearby(lat, lng, km) {
    try {
        showToast('Searching within ' + km + 'km radius...', 'info');
        
        const response = await fetch(
            'http://localhost:3000/api/farmers/nearby?lat=' + lat + '&lng=' + lng + '&km=' + km
        );
        
        if (!response.ok) throw new Error('Search failed');
        
        const farmers = await response.json();
        
        // Update farmers list with search results
        state.farmers = farmers;
        updateFarmerList();
        updateMapMarkers();
        updateStats();
        
        // Draw search circle
        if (state.searchCircle) {
            state.map.removeLayer(state.searchCircle);
        }
        
        state.searchCircle = L.circle([lat, lng], {
            radius: km * 1000,
            color: '#2196F3',
            fillColor: '#2196F3',
            fillOpacity: 0.1,
            weight: 2,
            dashArray: '5, 5'
        }).addTo(state.map);
        
        // Center map on search location
        state.map.setView([lat, lng], 12);
        
        showToast('Found ' + farmers.length + ' farmers within ' + km + 'km', 'success');
        
    } catch (error) {
        console.error('Search error:', error);
        showToast('Search failed: ' + error.message, 'error');
    }
}

// ============ TOAST NOTIFICATION ============
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast ' + type;
    
    // Show
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Hide after 3 seconds
    clearTimeout(toast._hideTimeout);
    toast._hideTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ============ EVENT LISTENERS ============
function setupEventListeners() {
    // Enter key on search fields triggers search
    ['searchLat', 'searchLng', 'searchKm'].forEach(id => {
        document.getElementById(id).addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('searchNearbyBtn').click();
            }
        });
    });
}

// ============ LOAD ON START ============
console.log('Farmer Land Registry App Loaded');
console.log('Remember: GeoJSON uses [lng, lat], Leaflet uses [lat, lng]');