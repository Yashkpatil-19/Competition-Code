const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory storage for aircraft data
let aircraftData = [];
let searchOperations = [];

// Aircraft search and rescue calculations
class AircraftSearchCalculator {
  constructor() {
    this.earthRadius = 6371; // Earth's radius in kilometers
  }

  // Calculate distance between two points using Haversine formula
  calculateDistance(lat1, lon1, lat2, lon2) {
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return this.earthRadius * c;
  }

  deg2rad(deg) {
    return deg * (Math.PI/180);
  }

  // Calculate most likely crash area based on last known position and flight data
  calculateCrashArea(lastLat, lastLon, altitude, speed, heading, timeSinceContact) {
    // Convert time to hours
    const hoursSinceContact = timeSinceContact / 3600;
    
    // Calculate maximum distance aircraft could have traveled
    const maxDistance = speed * hoursSinceContact;
    
    // Calculate search radius (conservative estimate)
    const searchRadius = Math.min(maxDistance * 0.8, 100); // Cap at 100km
    
    // Generate search area coordinates
    const searchArea = this.generateSearchArea(lastLat, lastLon, searchRadius);
    
    return {
      center: { lat: lastLat, lon: lastLon },
      radius: searchRadius,
      searchArea: searchArea,
      probability: this.calculateProbability(altitude, speed, timeSinceContact),
      priority: this.calculatePriority(altitude, speed, timeSinceContact)
    };
  }

  generateSearchArea(centerLat, centerLon, radius) {
    const points = [];
    const numPoints = 16;
    
    for (let i = 0; i < numPoints; i++) {
      const angle = (i * 2 * Math.PI) / numPoints;
      const lat = centerLat + (radius / this.earthRadius) * (180 / Math.PI) * Math.cos(angle);
      const lon = centerLon + (radius / this.earthRadius) * (180 / Math.PI) * Math.sin(angle) / Math.cos(centerLat * Math.PI / 180);
      points.push({ lat, lon });
    }
    
    return points;
  }

  calculateProbability(altitude, speed, timeSinceContact) {
    // Higher altitude and longer time since contact = lower probability
    const altitudeFactor = Math.max(0.1, 1 - (altitude / 10000));
    const timeFactor = Math.max(0.1, 1 - (timeSinceContact / 86400)); // 24 hours
    return Math.min(0.95, altitudeFactor * timeFactor);
  }

  calculatePriority(altitude, speed, timeSinceContact) {
    // Higher priority for lower altitude, higher speed, shorter time
    const altitudeScore = Math.max(0, 1 - (altitude / 10000));
    const speedScore = Math.min(1, speed / 800);
    const timeScore = Math.max(0, 1 - (timeSinceContact / 3600));
    
    return (altitudeScore + speedScore + timeScore) / 3;
  }
}

const calculator = new AircraftSearchCalculator();

// REST API Endpoints
app.get('/api/aircraft', (req, res) => {
  res.json(aircraftData);
});

app.post('/api/aircraft', (req, res) => {
  const { flightNumber, lastLat, lastLon, altitude, speed, heading, timeSinceContact } = req.body;
  
  if (!flightNumber || !lastLat || !lastLon) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const crashArea = calculator.calculateCrashArea(
    parseFloat(lastLat),
    parseFloat(lastLon),
    parseFloat(altitude) || 0,
    parseFloat(speed) || 0,
    parseFloat(heading) || 0,
    parseFloat(timeSinceContact) || 0
  );

  const aircraft = {
    id: Date.now().toString(),
    flightNumber,
    lastLat: parseFloat(lastLat),
    lastLon: parseFloat(lastLon),
    altitude: parseFloat(altitude) || 0,
    speed: parseFloat(speed) || 0,
    heading: parseFloat(heading) || 0,
    timeSinceContact: parseFloat(timeSinceContact) || 0,
    crashArea,
    status: 'missing',
    timestamp: new Date().toISOString()
  };

  aircraftData.push(aircraft);
  
  // Emit real-time update to all connected clients
  io.emit('aircraftAdded', aircraft);
  
  res.json(aircraft);
});

app.put('/api/aircraft/:id', (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  
  const aircraftIndex = aircraftData.findIndex(a => a.id === id);
  if (aircraftIndex === -1) {
    return res.status(404).json({ error: 'Aircraft not found' });
  }

  aircraftData[aircraftIndex] = { ...aircraftData[aircraftIndex], ...updateData };
  
  // Emit real-time update
  io.emit('aircraftUpdated', aircraftData[aircraftIndex]);
  
  res.json(aircraftData[aircraftIndex]);
});

app.delete('/api/aircraft/:id', (req, res) => {
  const { id } = req.params;
  
  const aircraftIndex = aircraftData.findIndex(a => a.id === id);
  if (aircraftIndex === -1) {
    return res.status(404).json({ error: 'Aircraft not found' });
  }

  const deletedAircraft = aircraftData.splice(aircraftIndex, 1)[0];
  
  // Emit real-time update
  io.emit('aircraftDeleted', id);
  
  res.json({ message: 'Aircraft deleted successfully', aircraft: deletedAircraft });
});

app.get('/api/search-operations', (req, res) => {
  res.json(searchOperations);
});

app.post('/api/search-operations', (req, res) => {
  const { aircraftId, searchArea, teamSize, equipment } = req.body;
  
  const operation = {
    id: Date.now().toString(),
    aircraftId,
    searchArea,
    teamSize: parseInt(teamSize) || 1,
    equipment: equipment || [],
    status: 'active',
    startTime: new Date().toISOString(),
    progress: 0
  };

  searchOperations.push(operation);
  
  // Emit real-time update
  io.emit('searchOperationAdded', operation);
  
  res.json(operation);
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Send current data to new client
  socket.emit('initialData', { aircraft: aircraftData, operations: searchOperations });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
  
  // Handle real-time search progress updates
  socket.on('updateSearchProgress', (data) => {
    const { operationId, progress } = data;
    const operation = searchOperations.find(op => op.id === operationId);
    if (operation) {
      operation.progress = progress;
      io.emit('searchProgressUpdated', { operationId, progress });
    }
  });
});

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Search & Rescue Tool server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to access the application`);
});
