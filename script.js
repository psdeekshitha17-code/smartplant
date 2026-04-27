
// ---------------- LOADER ----------------
window.onload = function () {
    setTimeout(() => {
        document.getElementById("loader").style.display = "none";
        document.getElementById("mainContent").style.display = "block";

        document.getElementById("user").innerText =
            localStorage.getItem("username") || "User";
    }, 1000);
};


// ---------------- GLOBAL ----------------
let allPlants = [];
let dataLoaded = false;

let mainChart, lineChart, growthChart;
let dashboardLoaded = false;


// ---------------- LOAD DATA ----------------
Promise.all([
    fetch("flower.json").then(res => res.json()),
    fetch("fruit.json").then(res => res.json()),
    fetch("vegetables.json").then(res => res.json()),
    fetch("others.json").then(res => res.json())
])
    .then(data => {
        allPlants = data.flat();
        dataLoaded = true;
    })
    .catch(err => console.log(err));


// ---------------- NAVIGATION ----------------
function showDashboard() {

    document.getElementById("homePage").style.display = "none";
    document.getElementById("dashboardPage").style.display = "block";
    document.getElementById("analyticsPage").style.display = "none";
    document.getElementById("aboutPage").style.display = "none";

    if (!dataLoaded) {
        setTimeout(showDashboard, 300);
        return;
    }

    if (!dashboardLoaded) {
        loadDashboard();
        dashboardLoaded = true;
    }
}

function showHome() {
    document.getElementById("aboutPage").style.display = "none";
    document.getElementById("analyticsPage").style.display = "none";
    document.getElementById("dashboardPage").style.display = "none";
    document.getElementById("homePage").style.display = "block";
}


// ---------------- LOGOUT ----------------
function logout() {
    localStorage.clear();
    window.location.href = "login.html";
}


// ---------------- HOME SENSOR ----------------
function updateData() {

    let m = parseInt(document.getElementById("m").value);
    let t = parseInt(document.getElementById("t").value);
    let h = parseInt(document.getElementById("h").value);

    if (!m || !t || !h) return;

    document.getElementById("moisture").innerText = m + "%";
    document.getElementById("temp").innerText = t + "°C";
    document.getElementById("humidity").innerText = h + "%";

    let status = "";

    if (m < 30) status = "💧 Needs Water";
    else if (m <= 70) status = "🌱 Healthy";
    else status = "⚠️ Overwatered";

    document.getElementById("status").innerText = status;

    // AI sync with dashboard
    applyAI(m, t, h);

    // clear input
    document.getElementById("m").value = "";
    document.getElementById("t").value = "";
    document.getElementById("h").value = "";
}


function runAI() {

    let m = parseInt(document.getElementById("aiM").value);
    let t = parseInt(document.getElementById("aiT").value);
    let h = parseInt(document.getElementById("aiH").value);

    if (isNaN(m) || isNaN(t) || isNaN(h)) {
        alert("Please enter all values");
        return;
    }

    // Run AI
    applyAI(m, t, h);

    // Update production chart also
    updateMainChartDynamic(m, t, h);
}
// ---------------- SEARCH ----------------
function searchPlant() {

    let input = document.getElementById("searchPlant").value.toLowerCase();
    let resultsDiv = document.getElementById("results");

    resultsDiv.innerHTML = "";

    if (!dataLoaded) {
        resultsDiv.innerHTML = "Loading...";
        resultsDiv.style.display = "block";
        return;
    }

    if (input === "") {
        resultsDiv.style.display = "none";
        return;
    }

    let filtered = allPlants.filter(p =>
        p.name.toLowerCase().includes(input)
    );

    resultsDiv.style.display = "block";

    filtered.slice(0, 6).forEach(p => {
        resultsDiv.innerHTML += `
        <div class="result-item">
            <b>${p.name}</b> (${p.type})<br>
        💧 Water: ${p.water}<br>
        🌡 Temp: ${p.temp}<br>
        🌱 Soil: ${p.soil}<br>
        🌿 Fertilizer: ${p.fertilizer}<br>
        🛠 Care: ${p.care}
    </div>`;
    });
}

// click outside
document.addEventListener("click", function (e) {
    let searchBox = document.querySelector(".search-box");
    let resultsDiv = document.getElementById("results");

    if (!searchBox || !resultsDiv) return;

    if (!searchBox.contains(e.target)) {
        resultsDiv.innerHTML = "";
        resultsDiv.style.display = "none";
    }
});


// ---------------- DASHBOARD ----------------
function loadDashboard() {

    updateStats();
    loadMainChart();

    // generate realistic weekly data from dataset
    updateWeeklyChart();

    // default AI values
    applyAI(45, 25, 60);
}


// ---------------- AI ENGINE ----------------
function applyAI(m, t, h) {

    let advice = "";

    if (m < 30) {
        advice = "💧 Soil is too dry.\n• Increase watering frequency\n• Check irrigation system\n• Add mulch to retain moisture\n• Monitor daily until stable";
    }
    else if (m > 70) {
        advice = "⚠️ Overwatering detected.\n• Reduce watering immediately\n• Improve drainage\n• Avoid stagnant water\n• Check root condition";
    }
    else if (t > 35) {
        advice = "🌡 Temperature too high.\n• Provide shade\n• Increase watering slightly\n• Avoid direct sunlight\n• Use cooling methods";
    }
    else if (t < 15) {
        advice = "❄️ Temperature too low.\n• Move plant indoors\n• Provide warmth\n• Avoid cold exposure\n• Monitor temperature closely";
    }
    else {
        advice = "🌱 Plant is healthy.\n• Maintain current conditions\n• Regular monitoring\n• Balanced watering\n• Keep good sunlight exposure";
    }

    document.getElementById("aiAdvice").innerText = advice;

    document.getElementById("tempDisplay").innerText = t + "°C";
    document.getElementById("humidityDisplay").innerText = "Humidity: " + h + "%";

    updateGrowthChart(m, t, h);
    updateWeeklyChart();
}
// ---------------- MAIN CHART ----------------
function loadMainChart() {

    let flowers = 0, fruits = 0, vegetables = 0, others = 0;

    allPlants.forEach(p => {
        if (p.type === "Flower") flowers++;
        else if (p.type === "Fruit") fruits++;
        else if (p.type === "Vegetable") vegetables++;
        else others++;
    });

    if (mainChart) mainChart.destroy();

    mainChart = new Chart(document.getElementById("mainChart"), {
        type: "bar",
        data: {
            labels: ["Flowers", "Fruits", "Vegetables", "Others"],
            datasets: [{
                label: "Plant Distribution",
                data: [flowers, fruits, vegetables, others]
            }]
        }
    });
}


// ---------------- GROWTH ----------------
function updateGrowthChart(m, t, h) {

    let overall = Math.floor((m + t + h) / 3);

    let newData = [m, t, h, overall];

    // ✅ If chart already exists → just update
    if (growthChart) {
        growthChart.data.datasets[0].data = newData;
        growthChart.update();
    }

    // ✅ If chart not created yet → create it
    else {
        growthChart = new Chart(document.getElementById("growthChart"), {
            type: "line",
            data: {
                labels: ["Moisture", "Temp", "Humidity", "Overall"],
                datasets: [{
                    label: "Growth Index",
                    data: newData,
                    borderColor: "#2e7d32",
                    backgroundColor: "rgba(46,125,50,0.2)",
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
}

// ---------------- WEEKLY ----------------
function updateWeeklyChart() {

    let weeklyData = [];

    // create variation using dataset size
    let base = Math.floor(allPlants.length / 10);

    for (let i = 0; i < 7; i++) {
        weeklyData.push(base + Math.floor(Math.random() * 20));
    }

    if (lineChart) lineChart.destroy();

    lineChart = new Chart(document.getElementById("lineChart"), {
        type: "line",
        data: {
            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
            datasets: [{
                label: "Plant Activity",
                data: weeklyData
            }]
        }
    });
}



function updateMainChartDynamic(m, t, h) {

    let base = getCategoryData();

    let variation = Math.floor((m + t + h) / 30);

    let newData = base.map(v => v + Math.floor(Math.random() * variation));

    if (mainChart) mainChart.destroy();

    mainChart = new Chart(document.getElementById("mainChart"), {
        type: "bar",
        data: {
            labels: ["Flowers", "Fruits", "Vegetables", "Others"],
            datasets: [{
                label: "Plant Distribution",
                data: newData
            }]
        }
    });
}
// ---------------- ANALYTICS ----------------
function getCategoryData() {

    let flowers = 0, fruits = 0, vegetables = 0, others = 0;

    allPlants.forEach(p => {
        if (p.type === "Flower") flowers++;
        else if (p.type === "Fruit") fruits++;
        else if (p.type === "Vegetable") vegetables++;
        else others++;
    });

    return [flowers, fruits, vegetables, others];
}


// ---------------- STATS ----------------
function updateStats() {

    document.getElementById("totalPlants").innerText =
        "🌱 Total Plants: " + allPlants.length;

    document.getElementById("avgWater").innerText =
        "💧 Avg Water: Medium";

    document.getElementById("avgTemp").innerText =
        "🌡 Avg Temp: 25°C";
}

// ---------------- SHOW ANALYTICS ----------------
function showAnalytics() {

    document.getElementById("homePage").style.display = "none";
    document.getElementById("dashboardPage").style.display = "none";
    document.getElementById("analyticsPage").style.display = "block";
    document.getElementById("aboutPage").style.display = "none";

    // 🔥 IMPORTANT: delay chart rendering
    setTimeout(() => {
        loadAnalytics();
    }, 100);
}


// ---------------- CHART VARIABLES ----------------
let analyticsChart, categoryChart;


// ---------------- LOAD ANALYTICS ----------------
function loadAnalytics() {

    const flowers = [60, 70, 75, 80];
    const fruits = [55, 65, 70, 78];
    const vegetables = [40, 50, 65, 72];
    const others = [50, 60, 55, 65];

    // LINE CHART
    if (analyticsChart) analyticsChart.destroy();

    analyticsChart = new Chart(document.getElementById("analyticsChart"), {
        type: "line",
        data: {
            labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
            datasets: [
                { label: "Flowers", data: flowers },
                { label: "Fruits", data: fruits },
                { label: "Vegetables", data: vegetables },
                { label: "Others", data: others }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });


    // 🔥 CATEGORY BAR CHART (THIS WAS MISSING / WRONG)
    if (categoryChart) categoryChart.destroy();

    categoryChart = new Chart(document.getElementById("categoryChart"), {
        type: "bar",
        data: {
            labels: ["Flowers", "Fruits", "Vegetables", "Others"],
            datasets: [{
                label: "Average Growth",
                data: [
                    avg(flowers),
                    avg(fruits),
                    avg(vegetables),
                    avg(others)
                ],
                backgroundColor: [
                    "#66bb6a",
                    "#42a5f5",
                    "#ffa726",
                    "#ab47bc"
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    generateInsights(flowers, fruits, vegetables, others);
}

// ---------------- AI INSIGHTS ----------------
function generateInsights(f, fr, v, o) {   // ✅ added 'o'

    let best = "Flowers";
    let max = avg(f);

    if (avg(fr) > max) {
        best = "Fruits";
        max = avg(fr);
    }

    if (avg(v) > max) {
        best = "Vegetables";
        max = avg(v);
    }

    if (avg(o) > max) {   // ✅ now works
        best = "Others";
        max = avg(o);
    }

    let text = `
🌱 Best Performing: ${best} (${max}% growth)

📈 Fruits show steady growth over weeks
⚠ Vegetables have slower performance
💧 Moisture levels need improvement
🌡 Maintain balanced temperature conditions
`;

    document.getElementById("analyticsAI").innerText = text;
}

function filterCategory(type) {

    let data;

    if (type === "flowers") data = [60, 70, 75, 80];
    if (type === "fruits") data = [55, 65, 70, 78];
    if (type === "vegetables") data = [40, 50, 65, 72];
    if (type === "others") data = [50, 60, 55, 65];

    // GRAPH
    if (analyticsChart) analyticsChart.destroy();

    analyticsChart = new Chart(document.getElementById("analyticsChart"), {
        type: "line",
        data: {
            labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
            datasets: [{
                label: type.toUpperCase(),
                data: data,
                borderColor: "#2e7d32",
                fill: false
            }]
        }
    });

    // 🔥 AI INSIGHT (MUST BE INSIDE FUNCTION)
    let avgValue = avg(data);
    let insight = "";

    if (avgValue > 70) {
        insight = `
🌱 Strong growth performance  
• Maintain current care routine  
• Ensure consistent watering  
• Monitor sunlight exposure  
• Continue regular observation  
        `;
    }
    else if (avgValue > 60) {
        insight = `
📈 Moderate growth  
• Improve watering schedule  
• Check soil nutrients  
• Maintain balanced temperature  
• Monitor plant health weekly  
        `;
    }
    else {
        insight = `
⚠ Needs improvement  
• Increase watering frequency  
• Improve soil quality  
• Check sunlight conditions  
• Avoid extreme temperature  
        `;
    }

    document.getElementById("analyticsAI").innerText =
        `${type.toUpperCase()} Analysis:\n${insight}`;
}

// ---------------- HELPER FUNCTION ----------------
function avg(arr) {
    return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
}

function showAboutus() {

    document.getElementById("homePage").style.display = "none";
    document.getElementById("dashboardPage").style.display = "none";
    document.getElementById("analyticsPage").style.display = "none";
    document.getElementById("aboutPage").style.display = "block";
}

function askAI() {

    let input = document.getElementById("chatInput").value.toLowerCase();
    let chatBox = document.getElementById("chatBox");

    // 🔥 GET VALUES PROPERLY
    let m = parseInt(document.getElementById("aiM").value);
    let t = parseInt(document.getElementById("aiT").value);
    let h = parseInt(document.getElementById("aiH").value);

    let response = "";

    // ⚠ CHECK IF INPUTS ARE EMPTY
    if ((input.includes("graph") || input.includes("chart")) && (isNaN(m) || isNaN(t) || isNaN(h))) {
        response = "⚠ Please enter Moisture, Temperature and Humidity first!";
    }

    // 🌱 WATER
    else if (input.includes("water")) {
        if (m < 30) response = "💧 Soil is dry. Increase watering immediately.";
        else if (m > 70) response = "⚠ Too much water. Reduce watering.";
        else response = "🌱 Water level is perfect.";
    }

    // 🌡 TEMPERATURE
    else if (input.includes("temperature")) {
        if (t > 35) response = "🌡 Too hot. Provide shade.";
        else if (t < 15) response = "❄ Too cold. Move indoors.";
        else response = "🌡 Temperature is ideal.";
    }

    // 💨 HUMIDITY
    else if (input.includes("humidity")) {
        if (h < 40) response = "💨 Low humidity. Increase moisture in air.";
        else response = "💨 Humidity is good.";
    }

    // 🌿 HEALTH
    else if (input.includes("health")) {
        if (m < 30 || t > 35) {
            response = "⚠ Plant is stressed. Needs care.\n• Water properly\n• Reduce temperature\n• Maintain humidity";
        } else {
            response = "🌱 Plant is healthy.\n• Continue same care\n• Monitor regularly";
        }
    }

    // 📊 GRAPH UPDATE (MAIN FIX)
    else if (input.includes("graph") || input.includes("chart")) {

        response = "📊 Updating graph based on your input values...";

        // 🔥 FORCE GRAPH UPDATE
        updateGrowthChart(m, t, h);
    }

    // 🤖 DEFAULT
    else {
        response = "🤖 Try asking: plant health, water, temperature, or update graph.";
    }

    // 💬 SHOW CHAT
    chatBox.innerHTML += `<p><b>You:</b> ${input}</p>`;
    chatBox.innerHTML += `<p><b>AI:</b> ${response}</p>`;

    document.getElementById("chatInput").value = "";
    chatBox.scrollTop = chatBox.scrollHeight;
}