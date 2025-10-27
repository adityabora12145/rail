document.addEventListener("DOMContentLoaded", () => {
  // Initialize dummy data when the application loads
  if (typeof initializeDummyData === "function") {
    initializeDummyData();
  }

  // --- 1. DOM Element Selectors ---
  const searchForm = document.querySelector(".search-card");
  const trainResultsContainer = document.getElementById("train-results");
  const homepageSection = document.getElementById("homepage");
  const myBookingsSection = document.getElementById("my-bookings-section");
  const myBookingsContainer = document.getElementById("my-bookings-container");

  const authLink = document.querySelector(".auth-link");
  const homeLink = document.querySelector('nav a[href="#"][class="active"]');
  const bookTicketLink = document.querySelector('nav a[href*="Book Ticket"]');
  const myBookingsLink = document.querySelector(".my-bookings-link");

  // Station Input Selectors
  const fromInput = document.getElementById("from-station-input");
  const toInput = document.getElementById("to-station-input");
  const dateInput = searchForm
    ? searchForm.querySelector('input[type="date"]')
    : null;
  // Prevent selecting past dates
  if (dateInput) {
    const today = new Date().toISOString().split("T")[0]; // Format: YYYY-MM-DD
    dateInput.setAttribute("min", today);
  }

  const stationDatalist = document.getElementById("station-suggestions");

  // Modal Selectors
  const modal = document.getElementById("auth-modal");
  const closeBtn = document.querySelector(".close-btn");
  const loginTabBtn = document.getElementById("show-login");
  const registerTabBtn = document.getElementById("show-register");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  // Form Input Selectors
  const loginEmailInput = document.getElementById("login-email");
  const loginPasswordInput = document.getElementById("login-password");
  const regNameInput = document.getElementById("reg-name");
  const regEmailInput = document.getElementById("reg-email");
  const regPasswordInput = document.getElementById("reg-password");

  // Check initial login state
  updateAuthUI();

  // Initialize Autofill Data on load
  populateStationDatalist();

  // --- 2. Event Listeners ---

  // A) Show/Hide Modal
  if (authLink) authLink.addEventListener("click", handleAuthLinkClick);
  if (closeBtn)
    closeBtn.addEventListener("click", () => (modal.style.display = "none"));
  if (modal)
    window.addEventListener("click", (e) => {
      if (e.target === modal) modal.style.display = "none";
    });

  // B) Modal Tab Switching
  if (loginTabBtn)
    loginTabBtn.addEventListener("click", () => showForm("login"));
  if (registerTabBtn)
    registerTabBtn.addEventListener("click", () => showForm("register"));

  // C) Form Submissions
  if (loginForm) loginForm.addEventListener("submit", handleLoginSubmit);
  if (registerForm)
    registerForm.addEventListener("submit", handleRegisterSubmit);

  // D) Search
  if (searchForm) searchForm.addEventListener("submit", handleSearchSubmit);

  // E) Navigation
  if (homeLink)
    homeLink.addEventListener("click", () => showSection("homepage"));
  if (bookTicketLink)
    bookTicketLink.addEventListener("click", () => showSection("homepage"));
  if (myBookingsLink)
    myBookingsLink.addEventListener("click", handleMyBookingsClick);

  // F) Dynamic Button Handlers (Delegated Events)
  if (trainResultsContainer)
    trainResultsContainer.addEventListener("click", handleBookNowClick);
  if (myBookingsContainer)
    myBookingsContainer.addEventListener("click", handleCancelTicketClick);

  // --- 3. Authentication Logic Handlers ---

  function handleAuthLinkClick(e) {
    e.preventDefault();
    const user = getCurrentUser(); // Function from data.js

    if (user) {
      // Log out logic if already logged in
      if (confirm("Are you sure you want to log out?")) {
        logoutUser(); // Function from auth.js
        updateAuthUI();
        showSection("homepage");
      }
    } else {
      // Show the login modal
      modal.style.display = "flex";
      showForm("login");
    }
  }

  function showForm(formType) {
    if (loginForm) loginForm.classList.remove("active");
    if (registerForm) registerForm.classList.remove("active");
    if (loginTabBtn) loginTabBtn.classList.remove("active");
    if (registerTabBtn) registerTabBtn.classList.remove("active");

    if (formType === "login") {
      if (loginForm) loginForm.classList.add("active");
      if (loginTabBtn) loginTabBtn.classList.add("active");
    } else if (formType === "register") {
      if (registerForm) registerForm.classList.add("active");
      if (registerTabBtn) registerTabBtn.classList.add("active");
    }
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const email = loginEmailInput.value;
    const password = loginPasswordInput.value;

    if (loginUser(email, password)) {
      // Function from auth.js
      alert(`Welcome back!`);
      modal.style.display = "none";
      updateAuthUI();
      loginForm.reset();
    } else {
      alert("Login Failed: Invalid email or password.");
    }
  }

  function handleRegisterSubmit(e) {
    e.preventDefault();
    const name = regNameInput.value;
    const email = regEmailInput.value;
    const password = regPasswordInput.value;

    if (password.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    if (registerUser(name, email, password)) {
      // Function from auth.js
      alert("Registration successful! You can now log in.");
      showForm("login");
      if (loginEmailInput) loginEmailInput.value = email;
    } else {
      alert("Registration failed. User may already exist or input is invalid.");
    }
  }

  // --- 4. Search & Booking Logic Handlers ---

  function handleSearchSubmit(e) {
    e.preventDefault();

    const fromStation = fromInput.value.toUpperCase().trim();
    const toStation = toInput.value.toUpperCase().trim();
    const date = dateInput.value;

    // Get the 3-letter station codes using the global map from data.js
    const sourceCode = STATION_MAP[fromStation];
    const destinationCode = STATION_MAP[toStation];

    if (!sourceCode || !destinationCode || !date) {
      alert("Please select stations from the list and a date.");
      return;
    }

    // Call the core logic function from booking.js, passing the CODES
    const matchedTrains = searchTrains(sourceCode, destinationCode, date);

    // Update the UI
    renderSearchResults(matchedTrains, fromStation, toStation, date);
  }

  function handleBookNowClick(e) {
    if (
      !e.target.classList.contains("btn-book") &&
      !e.target.classList.contains("btn-check")
    )
      return;

    const user = getCurrentUser();
    if (!user) {
      alert("You must log in to book a ticket.");
      modal.style.display = "flex";
      showForm("login");
      return;
    }

    // Get data from the train card element
    const trainCard = e.target.closest(".train-card");
    const trainNumber = trainCard.dataset.trainNumber;
    const trainDate = trainCard.dataset.trainDate;
    const sourceCode = trainCard.dataset.sourceCode;

    // For simplicity, assume a single passenger named after the logged-in user
    const passengers = [{ name: user.name, age: 30, gender: "M" }];

    const result = bookTicket(trainNumber, trainDate, sourceCode, passengers); // Function from booking.js

    if (result) {
      if (result.status === "CONFIRMED") {
        alert(
          `Booking Successful! PNR: ${result.pnr}. Total Fare: ₹${result.totalFare}`
        );
      } else if (result.status === "WAITLISTED") {
        alert(
          `Booking Waitlisted! PNR: ${result.pnr}. Your WL number is ${result.wlNumber}.`
        );
      }
      // Re-run search to update the available seats/waitlist UI
      handleSearchSubmit(new Event("submit"));
    } else {
      alert(
        "Booking failed. No seats available, or an internal error occurred."
      );
    }
  }

  function handleCancelTicketClick(e) {
    if (!e.target.classList.contains("btn-cancel")) return;

    const bookingCard = e.target.closest(".booking-card");
    const pnr = bookingCard.dataset.pnr;

    if (
      confirm(`Are you sure you want to cancel the booking with PNR: ${pnr}?`)
    ) {
      if (cancelTicket(pnr)) {
        // Function from booking.js
        alert(`Ticket with PNR ${pnr} has been cancelled.`);
        // Re-render my bookings
        handleMyBookingsClick(e);
      } else {
        alert("Cancellation failed. Booking not found.");
      }
    }
  }

  function handleMyBookingsClick(e) {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) {
      alert("Please log in to view your bookings.");
      modal.style.display = "flex";
      showForm("login");
      return;
    }

    // Switch view to my bookings section
    showSection("my-bookings");

    const myBookings = getMyBookings(); // Function from booking.js
    renderMyBookings(myBookings);
  }

  // --- 5. Autofill Function ---

  function populateStationDatalist() {
    const allStations = getAllStations(); // Function from data.js

    if (stationDatalist) {
      stationDatalist.innerHTML = "";
      allStations.forEach((stationName) => {
        const option = document.createElement("option");
        option.value = stationName;
        stationDatalist.appendChild(option);
      });
    }
  }

  // --- 6. UI Rendering Functions ---

  function updateAuthUI() {
    const user = getCurrentUser();
    if (user) {
      if (authLink) {
        authLink.textContent = `Welcome, ${user.name.split(" ")[0]} (Logout)`;
        authLink.style.backgroundColor = "var(--primary-color)";
        authLink.style.color = "white";
      }
    } else {
      if (authLink) {
        authLink.textContent = "Login/Sign Up";
        authLink.style.backgroundColor = "transparent";
        authLink.style.color = "var(--text-dark)";
      }
    }
  }

  function showSection(sectionId) {
    // Hide all major sections
    if (homepageSection) homepageSection.style.display = "none";
    if (trainResultsContainer) trainResultsContainer.style.display = "none";
    if (myBookingsSection) myBookingsSection.style.display = "none";

    // Remove 'active' class from all nav links
    document
      .querySelectorAll(".main-nav a")
      .forEach((a) => a.classList.remove("active"));

    // Show the requested section and set active nav links
    if (sectionId === "homepage") {
      if (homepageSection) homepageSection.style.display = "block";
      if (trainResultsContainer) trainResultsContainer.style.display = "block";
      if (homeLink) homeLink.classList.add("active");
      if (bookTicketLink) bookTicketLink.classList.add("active");
    } else if (sectionId === "my-bookings") {
      if (myBookingsSection) myBookingsSection.style.display = "block";
      if (myBookingsLink) myBookingsLink.classList.add("active");
    }
  }

  function renderSearchResults(trains, srcName, destName, date) {
    if (!trainResultsContainer) return;

    trainResultsContainer.innerHTML = "";

    // Add a search summary bar at the top
    const summaryHtml = `
            <div class="search-summary-bar container">
                <span>Journey: <strong>${srcName} (${
      trains.length > 0 ? trains[0].source : "N/A"
    }) → ${destName} (${
      trains.length > 0 ? trains[0].destination : "N/A"
    })</strong></span>
                <span>Date: <strong>${date}</strong></span>
                <span>Trains Found: <strong>${trains.length}</strong></span>
            </div>
        `;
    trainResultsContainer.insertAdjacentHTML("afterbegin", summaryHtml);

    if (trains.length === 0) {
      trainResultsContainer.innerHTML +=
        '<p class="no-results">No trains found for this route on the selected date.</p>';
      return;
    }

    trains.forEach((train) => {
      let statusText, statusClass, buttonHtml;

      if (train.availableSeats > 0) {
        statusText = `${train.availableSeats} Seats Available`;
        statusClass = "available";
        buttonHtml = `<button class="btn btn-book">Book Now</button>`;
      } else if (train.availableSeats <= 0 && train.waitlistLength >= 0) {
        // All sold out, showing waitlist position
        statusText = `WL ${train.waitlistLength + 1} (Waitlist)`;
        statusClass = "rac";
        buttonHtml = `<button class="btn btn-check">Join Waitlist</button>`;
      } else {
        // Truly sold out/unavailable
        statusText = "Sold Out";
        statusClass = "sold-out";
        buttonHtml = `<button class="btn btn-sold-out" disabled>Sold Out</button>`;
      }

      const trainHtml = `
                <div class="train-card" 
                     data-train-number="${train.trainNumber}" 
                     data-train-date="${date}"
                     data-source-code="${train.source}">
                    <div class="card-header">
                        <h3 class="train-name">${train.name} - ${train.trainNumber}</h3>
                        <div class="timing-info">
                            <span class="time-route">${train.departure} (${train.source}) → ${train.arrival} (${train.destination})</span>
                            <span class="duration">Duration: (Approximate)</span>
                        </div>
                    </div>
                    <div class="class-info">
                        <div class="class-item">
                            <span class="class-name">AC 3 Tier (3A)</span>
                            <span class="fare">₹${train.fare}</span>
                            <span class="status ${statusClass}">${statusText}</span>
                            ${buttonHtml}
                        </div>
                    </div>
                </div>
            `;
      trainResultsContainer.innerHTML += trainHtml;
    });
  }

  function renderMyBookings(bookings) {
    if (!myBookingsContainer) return;

    myBookingsContainer.innerHTML = "";

    if (bookings.length === 0) {
      myBookingsContainer.innerHTML =
        '<p class="no-results">You have no current or past bookings/waitlist entries.</p>';
      return;
    }

    bookings.forEach((booking) => {
      let statusText, statusClass, buttonHtml;
      const fareDisplay =
        booking.status === "WAITLISTED" ? "N/A" : `₹${booking.totalFare}`;
      const pnrDisplay = booking.pnr;
      const wlDisplay =
        booking.status === "WAITLISTED" ? `(WL: ${booking.wlNumber})` : "";

      if (booking.status === "CONFIRMED") {
        statusText = "CONFIRMED";
        statusClass = "available";
        buttonHtml = `<button class="btn btn-sold-out btn-cancel">Cancel Ticket</button>`;
      } else if (booking.status === "WAITLISTED") {
        statusText = `WAITLISTED ${wlDisplay}`;
        statusClass = "rac";
        buttonHtml = `<button class="btn btn-sold-out btn-cancel">Cancel WL</button>`;
      } else {
        // Cancelled
        statusText = "CANCELLED";
        statusClass = "sold-out";
        buttonHtml = `<button class="btn btn-sold-out" disabled>Cancelled</button>`;
      }

      const passengerList = booking.passengers
        .map((p) => `<li>${p.name} (${p.age} / ${p.gender})</li>`)
        .join("");

      const bookingHtml = `
                <div class="train-card booking-card" data-pnr="${pnrDisplay}">
                    <div class="card-header">
                        <h3 class="train-name">${booking.trainName} - ${booking.trainNumber}</h3>
                        <div class="timing-info">
                            <span class="time-route">${booking.source} → ${booking.destination}</span>
                            <span class="duration">Booked On: ${booking.bookingDate}</span>
                        </div>
                    </div>
                    <div class="class-info booking-details">
                        <p><strong>PNR:</strong> ${pnrDisplay}</p>
                        <p><strong>Status:</strong> <span class="status ${statusClass}">${statusText}</span></p>
                        <p><strong>Total Fare:</strong> ${fareDisplay}</p>
                        <p><strong>Passengers (${booking.passengers.length}):</strong></p>
                        <ul>${passengerList}</ul>
                        ${buttonHtml}
                    </div>
                </div>
            `;
      myBookingsContainer.innerHTML += bookingHtml;
    });
  }
});
