// Note: This file relies on data.js for:
// getData, saveData, getCurrentUser, getTrainGraph, saveTrainGraph, and the global keys

// --- Graph Helper Function ---

/**
 * Finds a train object and its location (sourceStation) within the graph.
 */
function findTrainInGraph(graph, trainNumber) {
    for (const sourceStation in graph) {
        const trainIndex = graph[sourceStation].findIndex(t => t.trainNumber === trainNumber);
        if (trainIndex !== -1) {
            return {
                train: graph[sourceStation][trainIndex], 
                sourceStation: sourceStation,
                index: trainIndex
            };
        }
    }
    return null;
}


// --- 1. Search Function ---

/**
 * Searches for trains between source and destination on a specific date.
 */
function searchTrains(source, destination, date) {
    const trainGraph = getTrainGraph();
    
    const src = source.toUpperCase();
    const dest = destination.toUpperCase();

    // The graph is keyed by source station
    if (trainGraph[src]) {
        // Filter the connections (edges) for the specific destination
        const matchingTrains = trainGraph[src].filter(train => train.destination === dest);
        
        // Map to add context (source and date) and return a new array
        return matchingTrains.map(train => ({ 
            ...train, 
            source: src,
            date: date,
            // Calculate the current waitlist length for display
            waitlistLength: getData(WAITLIST_KEY).filter(w => w.trainNumber === train.trainNumber).length
        }));
    }
    
    return [];
}


// --- 2. Booking Function (UPDATED for Waitlist Queue) ---

/**
 * Books a ticket or adds a passenger to the waitlist.
 */
function bookTicket(trainNumber, date, sourceStation, passengers) {
    const user = getCurrentUser();
    if (!user) return console.error("Booking failed: User not logged in.");

    let trainGraph = getTrainGraph();
    const trainInfo = findTrainInGraph(trainGraph, trainNumber);
    
    if (!trainInfo) return console.error("Booking failed: Train not found.");
    
    const numTickets = passengers.length;
    const foundTrain = trainInfo.train;
    
    let bookings = getData(BOOKING_KEY);
    let waitlist = getData(WAITLIST_KEY);

    if (foundTrain.availableSeats >= numTickets) {
        // --- CONFIRMED BOOKING ---

        // 1. Update Train Seats (Decrement available seats)
        foundTrain.availableSeats -= numTickets;
        saveTrainGraph(trainGraph);

        // 2. Create Booking Record
        const newBooking = {
            pnr: Date.now().toString().slice(-10), 
            trainNumber: trainNumber,
            trainName: foundTrain.name, 
            date: date,
            bookedBy: user.email,
            passengers: passengers,
            status: 'CONFIRMED',
            totalFare: foundTrain.fare * numTickets,
            bookingDate: new Date().toISOString().split('T')[0],
            source: sourceStation,
            destination: foundTrain.destination
        };

        bookings.push(newBooking);
        saveData(BOOKING_KEY, bookings);

        return newBooking;

    } else {
        // --- WAITLIST BOOKING ---
        const waitlistNumber = waitlist.length + 1; // Simple counter for WL position

        const newWaitlistEntry = {
            pnr: Date.now().toString().slice(-10), 
            trainNumber: trainNumber,
            trainName: foundTrain.name, 
            date: date,
            bookedBy: user.email,
            passengers: passengers,
            status: 'WAITLISTED',
            wlNumber: waitlistNumber,
            fare: foundTrain.fare, // Store fare temporarily for confirmation calculation
            bookingDate: new Date().toISOString().split('T')[0],
            source: sourceStation,
            destination: foundTrain.destination
        };

        waitlist.push(newWaitlistEntry); // Add to the end of the queue
        saveData(WAITLIST_KEY, waitlist);
        
        console.log(`Booking waitlisted for ${user.name}. WL: ${waitlistNumber}`);
        return newWaitlistEntry;
    }
}


// --- 3. Cancellation Function (Updates Graph & Processes Waitlist) ---

/**
 * Cancels a ticket by PNR and processes the waitlist queue.
 */
function cancelTicket(pnr) {
    let bookings = getData(BOOKING_KEY);
    let waitlist = getData(WAITLIST_KEY);
    let trainGraph = getTrainGraph();
    
    // Check in CONFIRMED bookings first
    let bookingIndex = bookings.findIndex(b => b.pnr === pnr);

    if (bookingIndex !== -1 && bookings[bookingIndex].status !== 'CANCELLED') {
        const booking = bookings[bookingIndex];
        const numTickets = booking.passengers.length;
        
        // 1. Update Booking Status
        bookings[bookingIndex].status = 'CANCELLED';
        
        // 2. Update Train Seats (Return seats & process waitlist)
        const trainInfo = findTrainInGraph(trainGraph, booking.trainNumber);
        
        if (trainInfo) {
            // A. Process Waitlist Queue (FIFO logic)
            // Filter waitlist entries for this specific train and date
            const trainWaitlist = waitlist.filter(w => 
                w.trainNumber === booking.trainNumber && 
                w.date === booking.date
            );
            
            // Temporary pool of released seats
            let releasedSeats = numTickets;

            for (let i = 0; i < trainWaitlist.length && releasedSeats > 0; i++) {
                const waitlistEntry = trainWaitlist[i];
                const ticketsNeeded = waitlistEntry.passengers.length;

                if (releasedSeats >= ticketsNeeded) {
                    // i. Confirm the Waitlist Entry
                    waitlistEntry.status = 'CONFIRMED';
                    waitlistEntry.totalFare = waitlistEntry.fare * ticketsNeeded;
                    waitlistEntry.bookingDate = new Date().toISOString().split('T')[0];
                    delete waitlistEntry.fare; 
                    delete waitlistEntry.wlNumber;

                    // ii. Move entry from waitlist to bookings
                    bookings.push(waitlistEntry);
                    
                    // iii. Consume the released seats
                    releasedSeats -= ticketsNeeded;
                    
                    console.log(`Waitlist entry ${waitlistEntry.pnr} confirmed due to cancellation.`);
                    
                    // Remove the confirmed entry from the waitlist
                    waitlist = waitlist.filter(w => w.pnr !== waitlistEntry.pnr);
                    i--; // Decrement index since we removed an element
                }
            }

            // B. Return any unused released seats to the general pool
            trainInfo.train.availableSeats += releasedSeats;
            saveTrainGraph(trainGraph);
        } else {
            console.error('Train data not found during cancellation.');
        }

        // 3. Save ALL updated data structures
        saveData(WAITLIST_KEY, waitlist); 
        saveData(BOOKING_KEY, bookings); 
        
        return true;
    } 

    // Check in WAITLISTED bookings
    let waitlistIndex = waitlist.findIndex(w => w.pnr === pnr);
    if (waitlistIndex !== -1) {
        // Just remove from waitlist queue
        waitlist.splice(waitlistIndex, 1);
        saveData(WAITLIST_KEY, waitlist);
        console.log(`Waitlisted booking ${pnr} successfully cancelled/removed.`);
        return true;
    }

    return false;
}

/**
 * Retrieves all bookings and waitlist entries for the currently logged-in user.
 */
function getMyBookings() {
    const user = getCurrentUser();
    if (!user) return [];

    const allBookings = getData(BOOKING_KEY);
    let allWaitlist = getData(WAITLIST_KEY); // Use let because we might modify WL numbers

    // Filter confirmed/cancelled bookings
    const userBookings = allBookings.filter(b => b.bookedBy === user.email);

    // Filter waitlisted entries and assign WL number dynamically
    const userWaitlist = allWaitlist
        .filter(w => w.bookedBy === user.email)
        .map((w, index) => ({
            ...w,
            wlNumber: index + 1 // Dynamic WL number based on current queue position
        }));

    return [...userBookings, ...userWaitlist].sort((a, b) => 
        new Date(b.bookingDate) - new Date(a.bookingDate) // Sort by most recent date
    );
}