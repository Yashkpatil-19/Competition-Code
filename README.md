# Search & Rescue Tool - Missing Aircraft Locator

A sophisticated software tool for calculating and visualizing the most likely crash area of missing aircraft, helping to minimize search time and maximize rescue effectiveness.

## 🚁 Features

### Core Functionality
- **Advanced Crash Area Calculation**: Uses mathematical algorithms to determine the most likely crash location based on last known coordinates, altitude, speed, and heading
- **Real-time Updates**: WebSocket-powered live updates across all connected clients
- **Interactive Map Visualization**: SVG-based map showing search areas, crash probabilities, and aircraft positions
- **Search Operation Management**: Track and manage active search and rescue missions

### Immersive UI/UX
- **Custom Cursor Effects**: Magnetic hover effects and particle trails for enhanced engagement
- **Interactive Reveal Mechanism**: Cursor movements dynamically highlight key information
- **Bold Typography & Animations**: Modern, cutting-edge design with smooth transitions
- **Mobile Responsive**: Fully responsive design that works on all devices

### Real-time Collaboration
- **Live Aircraft Tracking**: Real-time updates when new aircraft cases are added
- **Search Progress Monitoring**: Live progress updates for search operations
- **Multi-client Synchronization**: All connected clients stay in sync automatically

## 🛠️ Technical Stack

### Backend
- **Node.js** with **Express.js** for the server
- **Socket.IO** for real-time WebSocket communication
- **Advanced Mathematical Algorithms** for crash area calculations using Haversine formula
- **RESTful API** with full CRUD operations

### Frontend
- **Vanilla JavaScript** (no frameworks)
- **HTML5** with semantic markup
- **CSS3** with modern features (Grid, Flexbox, Custom Properties)
- **WebSocket Client** for real-time communication

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd search-rescue-tool
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Access the application**
   Open your browser and navigate to `http://localhost:3000`

## 🚀 Usage

### Adding a Missing Aircraft
1. Fill out the aircraft information form with:
   - Flight number
   - Last known latitude and longitude
   - Altitude, speed, and heading (optional)
   - Time since last contact
2. Click "Calculate Search Area"
3. The system will automatically calculate the most likely crash area

### Viewing Aircraft Details
1. Click on any aircraft card in the "Active Cases" section
2. View detailed information including:
   - Flight information
   - Last known position
   - Search analysis with crash probability
   - Interactive map visualization

### Managing Search Operations
1. Select an aircraft to view its details
2. Click "Start Search Operation" to create a new search mission
3. Monitor progress in real-time across all connected clients

## 🔧 API Endpoints

### Aircraft Management
- `GET /api/aircraft` - Get all aircraft cases
- `POST /api/aircraft` - Add new aircraft case
- `PUT /api/aircraft/:id` - Update aircraft information
- `DELETE /api/aircraft/:id` - Remove aircraft case

### Search Operations
- `GET /api/search-operations` - Get all search operations
- `POST /api/search-operations` - Create new search operation

### WebSocket Events
- `aircraftAdded` - New aircraft case added
- `aircraftUpdated` - Aircraft information updated
- `aircraftDeleted` - Aircraft case removed
- `searchOperationAdded` - New search operation started
- `searchProgressUpdated` - Search progress updated

## 🎯 Key Algorithms

### Crash Area Calculation
The system uses advanced mathematical algorithms to calculate the most likely crash area:

1. **Haversine Formula**: Calculates distances between geographic coordinates
2. **Probability Analysis**: Factors in altitude, speed, and time since contact
3. **Search Radius Calculation**: Conservative estimates based on flight data
4. **Priority Scoring**: Determines search priority based on multiple factors

### Real-time Updates
- WebSocket connections for instant data synchronization
- Event-driven architecture for efficient updates
- Automatic reconnection handling

## 🎨 Design Features

### Custom Cursor Effects
- Magnetic hover effects on interactive elements
- Particle trail system for visual appeal
- Smooth transitions and animations

### Interactive Elements
- Hover effects that reveal additional information
- Dynamic highlighting of key problem statement areas
- Responsive animations that enhance user engagement

### Modern UI/UX
- Dark theme with high contrast
- Gradient backgrounds and modern typography
- Smooth animations and transitions
- Mobile-first responsive design

## 🔍 Debug Challenge

The code includes one intentional bug that needs to be found and fixed to make the project fully functional. Can you identify and resolve it?

**Hint**: Check the WebSocket connection and real-time update functionality.

## 📱 Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Inspired by real search and rescue operations
- Built with modern web technologies for maximum performance
- Designed for emergency response teams and aviation authorities

---

**Note**: This tool is designed for educational and demonstration purposes. In real emergency situations, always follow official protocols and coordinate with appropriate authorities.
