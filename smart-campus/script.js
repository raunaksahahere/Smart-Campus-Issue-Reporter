import { db, storage } from "./firebase.js";
import {
  collection,
  addDoc,
  getDocs,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

let map, marker;

function initMap() {
  map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: 20.5937, lng: 78.9629 },
    zoom: 15
  });

  map.addListener("click", (e) => {
    if (marker) marker.setMap(null);
    marker = new google.maps.Marker({
      position: e.latLng,
      map
    });

    document.getElementById("lat").value = e.latLng.lat();
    document.getElementById("lng").value = e.latLng.lng();
  });
}

window.onload = initMap;

// Gemini AI Summary
async function generateSummary(text) {
  const res = await fetch(
    "https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=YOUR_GEMINI_API_KEY",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Summarize this issue: ${text}` }] }]
      })
    }
  );
  const data = await res.json();
  return data.candidates[0].content.parts[0].text;
}

// Submit Issue
document.getElementById("issueForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const imgFile = document.getElementById("image").files[0];
  let imageURL = "";

  if (imgFile) {
    const imgRef = ref(storage, `issues/${Date.now()}_${imgFile.name}`);
    await uploadBytes(imgRef, imgFile);
    imageURL = await getDownloadURL(imgRef);
  }

  const summary = await generateSummary(
    document.getElementById("description").value
  );

  await addDoc(collection(db, "issues"), {
    name: name.value,
    email: email.value,
    category: category.value,
    description: description.value,
    aiSummary: summary,
    image: imageURL,
    lat: lat.value,
    lng: lng.value,
    status: "Pending",
    time: Timestamp.now()
  });

  alert("Issue submitted successfully!");
  loadIssues();
});

// Load Issues
async function loadIssues() {
  const snapshot = await getDocs(collection(db, "issues"));
  const list = document.getElementById("issuesList");
  list.innerHTML = "";

  snapshot.forEach(doc => {
    const d = doc.data();
    list.innerHTML += `
      <div class="issue-card">
        <h3>${d.category}</h3>
        <p>${d.aiSummary || d.description}</p>
        ${d.image ? `<img src="${d.image}" class="issue-img">` : ""}
        <p class="location">📍 ${d.lat}, ${d.lng}</p>
        <span class="status ${d.status.toLowerCase()}">${d.status}</span>
      </div>
    `;
  });
}


loadIssues();

window.openLogin = function () {
  document.getElementById("loginModal").style.display = "flex";
};

window.closeLogin = function () {
  document.getElementById("loginModal").style.display = "none";
};


async function showIssuesOnMap() {
  const snapshot = await getDocs(collection(db, "issues"));

  snapshot.forEach(doc => {
    const d = doc.data();
    if (d.lat && d.lng) {
      new google.maps.Marker({
        position: { lat: Number(d.lat), lng: Number(d.lng) },
        map,
        title: d.category
      });
    }
  });
}
