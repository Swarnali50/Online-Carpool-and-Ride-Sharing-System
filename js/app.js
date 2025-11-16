/* app.js — core logic for passenger requests & driver responses */

const App = (function(){
  const USERS = "oc_users";
  const REQS = "oc_requests";
  const LOCS = "oc_locations";
  const CUR = "oc_currentUser";

  const defaultLocations = [
    "Kolkata",
    "Howrah",
    "Durgapur",
    "Ranchi",
    "Patna",
    "Jamshedpur",
    "Dhanbad"
  ];

  // sample drivers for demo
  const sampleDrivers = [
    { id: "D1", name: "Amit", email: "amit@example.com", phone: "9000000001", password: "pass", role: "driver", vehicle: { model: "Swift", number: "WB01AA1234", seats: 3 } },
    { id: "D2", name: "Rahul", email: "rahul@example.com", phone: "9000000002", password: "pass", role: "driver", vehicle: { model: "Ertiga", number: "WB02BB2345", seats: 4 } }
  ];

  // Save / Load helpers
  function save(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
  function load(key) { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
  function ensure(key, initial) { const v = load(key); if (v === null) { save(key, initial); return initial; } return v; }

  return {
    init() {
      // locations
      ensure(LOCS, defaultLocations);
      // users: ensure sample drivers exist (only add if users empty)
      const existingUsers = load(USERS);
      if (!existingUsers || !existingUsers.length) {
        save(USERS, sampleDrivers);
      }
      // requests initialize
      ensure(REQS, []);
    },

    renderNav(containerId) {
      const el = document.getElementById(containerId);
      if (!el) return;
      const user = this.getCurrentUser();
      let html = `<header class="navbar"><div class="nav-left"><a class="brand" href="index.html">Carpool</a></div><div class="nav-right">`;

      if (!user) {
        html += `<a href="index.html">Home</a>
                 <a href="register.html">Register</a>
                 <a href="login.html">Login</a>`;
      } else if (user.role === "passenger") {
        html += `<a href="index.html">Home</a>
                 <a href="request-ride.html">Request Ride</a>
                 <a href="passenger-dashboard.html">My Requests</a>
                 <a href="#" id="logoutBtn">Logout</a>
                 <span class="nav-user">Hi, ${user.name}</span>`;
      } else if (user.role === "driver") {
        html += `<a href="index.html">Home</a>
                 <a href="driver-dashboard.html">Requests</a>
                 <a href="#" id="logoutBtn">Logout</a>
                 <span class="nav-user">Hi, ${user.name}</span>`;
      } else {
        html += `<a href="index.html">Home</a><a href="#" id="logoutBtn">Logout</a>`;
      }

      html += `</div></header>`;
      el.innerHTML = html;

      const logout = document.getElementById("logoutBtn");
      if (logout) {
        logout.addEventListener("click", (e) => {
          e.preventDefault();
          this.logout();
          this.renderNav(containerId);
          window.location.href = "index.html";
        });
      }
    },

    /* LOCATION */
    getLocations() { return load(LOCS) || defaultLocations; },

    /* USERS */
    registerUser(data) {
      const users = load(USERS) || [];
      if (!data.name || !data.email || !data.phone || !data.password || !data.role) {
        return { success: false, message: "Fill required fields." };
      }
      const dup = users.find(u => u.email === data.email || u.phone === data.phone);
      if (dup) return { success: false, message: "User exists with same email/phone." };
      data.id = "U" + Date.now();
      users.push(data);
      save(USERS, users);
      return { success: true };
    },

    login(id, password) {
      const users = load(USERS) || [];
      const user = users.find(u => (u.email === id || u.phone === id) && u.password === password);
      if (!user) return { success: false, message: "Invalid credentials." };
      localStorage.setItem(CUR, JSON.stringify(user));
      return { success: true, user };
    },

    logout() { localStorage.removeItem(CUR); },

    getCurrentUser() { return load(CUR); },

    /* REQUESTS (passenger -> driver) */
    createRequest(req) {
      const requests = load(REQS) || [];
      // validation
      if (!req.passengerId || !req.pickup || !req.drop || !req.date || !req.seats) {
        return { success: false, message: "Incomplete request." };
      }
      // ensure date not empty
      if (!req.date) return { success: false, message: "Select a date." };
      // create id
      req.id = "REQ" + Date.now();
      requests.push(req);
      save(REQS, requests);
      return { success: true };
    },

    getRequestsByPassenger(passengerId) {
      const requests = load(REQS) || [];
      return requests.filter(r => r.passengerId === passengerId).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    },

    getAllRequests() {
      // drivers see all requests (optionally only pending first)
      return (load(REQS) || []).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    },

    respondToRequest(requestId, action, driver) {
      const requests = load(REQS) || [];
      const idx = requests.findIndex(r => r.id === requestId);
      if (idx === -1) return { success: false, message: "Request not found." };

      const req = requests[idx];
      if (req.status !== "pending") return { success: false, message: "Already responded." };

      if (!driver || driver.role !== "driver") return { success: false, message: "Only drivers can respond." };

      if (action === 'accept') {
        req.status = "accepted";
        req.driverId = driver.id;
        req.driverName = driver.name;
      } else if (action === 'reject') {
        req.status = "rejected";
        req.driverId = driver.id;
        req.driverName = driver.name;
      } else {
        return { success: false, message: "Unknown action." };
      }

      requests[idx] = req;
      save(REQS, requests);
      return { success: true };
    }
  };
})();
