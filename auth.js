// Note: This file relies on getData and saveData from data.js

// --- Registration Logic ---

/**
 * Registers a new user.
 * @param {string} name - User's full name.
 * @param {string} email - User's unique email (used as ID).
 * @param {string} password - User's password.
 * @returns {boolean} True if registration was successful, false if user already exists.
 */
function registerUser(name, email, password) {
    let users = getData(USER_KEY);
    
    // Check if user already exists
    if (users.find(u => u.email === email)) {
        console.error('Registration failed: User with this email already exists.');
        return false;
    }

    // Input validation
    if (!name || !email || password.length < 6) {
        console.error('Registration failed: Invalid input details.');
        return false;
    }

    const newUser = {
        name: name,
        email: email,
        password: password, // In a real app, this would be hashed!
        bookings: []
    };

    // Add the new user to the users array
    users.push(newUser);
    
    // Save the updated array back to localStorage
    saveData(USER_KEY, users);
    
    console.log(`User ${name} registered successfully.`);
    return true;
}


// --- Login Logic ---

/**
 * Logs a user into the system.
 * @param {string} email - User's email.
 * @param {string} password - User's password.
 * @returns {Object|null} The user object if successful, otherwise null.
 */
function loginUser(email, password) {
    const users = getData(USER_KEY);
    
    // Find the user object in the array
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        // Simple client-side session management
        localStorage.setItem('currentUser', JSON.stringify({ email: user.email, name: user.name }));
        console.log('Login successful for:', user.name);
        return user;
    } else {
        console.error('Login failed: Invalid email or password, or user not registered.');
        return null;
    }
}

// --- Logout Logic ---

function logoutUser() {
    // 1. Clear the active user session
    localStorage.removeItem('currentUser');
    
    // 2. Clear ALL application data keys for a full reset
    // This ensures that all saved users, trains, bookings, and waitlist
    // are removed, forcing a re-initialization on the next page load.
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TRAIN_GRAPH_KEY);
    localStorage.removeItem(BOOKING_KEY);
    localStorage.removeItem(WAITLIST_KEY);

    console.log('Logout successful. All application data has been reset.');

    // Redirect or refresh the page to apply the reset and re-initialize dummy data
    window.location.reload(); 
}