// Data Keys for Local Storage
const USER_KEY = 'railConnectUsers';
const TRAIN_GRAPH_KEY = 'railConnectTrainGraph';
const BOOKING_KEY = 'railConnectBookings';
const WAITLIST_KEY = 'railConnectWaitlist'; // Key for the Waitlist Queue

// --- Station Mapping ---
// Map of Full Name (UPPERCASE) to Code
const STATION_MAP = {
    'DEHRADUN': 'DDN',
    'NEW DELHI': 'NDLS',
    'HOWRAH JUNCTION': 'HWH',
    'LUCKNOW JUNCTION': 'LJN',
    'C.S.M.T MUMBAI': 'CSTM',
};

// --- Data Retrieval and Persistence ---

function getData(key) {
    const data = localStorage.getItem(key);
    // Returns simple array data (Users/Bookings/Waitlist) or empty array if not found
    return data ? JSON.parse(data) : [];
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// --- Graph Helper Functions (Used by booking.js) ---

function getTrainGraph() {
    const graphData = localStorage.getItem(TRAIN_GRAPH_KEY);
    // The graph is stored as a JavaScript Object (Adjacency Map)
    return graphData ? JSON.parse(graphData) : {};
}

function saveTrainGraph(graph) {
    localStorage.setItem(TRAIN_GRAPH_KEY, JSON.stringify(graph));
}

function getAllStations() {
    return Object.keys(STATION_MAP); 
}

// --- Authentication Helper (Used by script.js to check login) ---
function getCurrentUser() {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
}


// --- Initializing Dummy Data ---

function initializeDummyData() {
    // 1. Initial Users Array
    const initialUsers = [
        { email: 'test@user.com', password: 'password123', name: 'Test User' }
    ];
    if (getData(USER_KEY).length === 0) {
        saveData(USER_KEY, initialUsers);
    }
    
    // FIX: Ensures the app starts logged out
    localStorage.removeItem('currentUser'); 

    // 2. Train Routes Data: Graph (Seats kept low for waitlist testing)
    const trainGraph = {
        'DDN': [
            { destination: 'NDLS', trainNumber: '12017', name: 'Shatabdi Express', departure: '06:45', arrival: '12:55', fare: 1200, availableSeats: 2 }, 
            { destination: 'HWH', trainNumber: '12328', name: 'Upasana Express', departure: '13:05', arrival: '17:40', fare: 2500, availableSeats: 80 },
            { destination: 'LJN', trainNumber: '14266', name: 'Dehradun Express', departure: '18:15', arrival: '07:40', fare: 950, availableSeats: 200 }
        ],
        'NDLS': [
            { destination: 'CSTM', trainNumber: '12925', name: 'Paschim Express', departure: '14:30', arrival: '07:00', fare: 1500, availableSeats: 300 },
            { destination: 'DDN', trainNumber: '12018', name: 'Shatabdi Express (Return)', departure: '16:30', arrival: '22:40', fare: 1200, availableSeats: 150 }
        ],
    };
    if (Object.keys(getTrainGraph()).length === 0) {
        saveTrainGraph(trainGraph);
    }

    // 3. Initial Bookings Array (Always ensure the array exists)
    if (getData(BOOKING_KEY).length === 0) {
        saveData(BOOKING_KEY, []);
    }
    
    // 4. Initial Waitlist Array (Queue)
    if (getData(WAITLIST_KEY).length === 0) {
        saveData(WAITLIST_KEY, []);
    }
}