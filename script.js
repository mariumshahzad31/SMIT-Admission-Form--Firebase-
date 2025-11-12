import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDURPFToSg-f_uTJIB8mquZ6jMR6u-Kg8Y",
  authDomain: "mariumshahzad-d9162.firebaseapp.com",
  projectId: "mariumshahzad-d9162",
  storageBucket: "mariumshahzad-d9162.firebasestorage.app",
  messagingSenderId: "35709346831",
  appId: "1:35709346831:web:f4c97c7f1a49196142af7a",
  measurementId: "G-6YVW08P6SL"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("admissionForm");
  const photoInput = document.getElementById("photo");
  const photoPreview = document.getElementById("photoPreview");
  const successMessage = document.getElementById("successMessage");
  const phoneInput = document.getElementById("phone");
  const cnicInput = document.getElementById("cnic");

  if (phoneInput) {
    phoneInput.addEventListener("input", (e) => {
      let value = e.target.value.replace(/\D/g, "");
      if (value.length > 0 && value[0] !== "0" && value[0] !== "3") {
        value = "0" + value;
      }
      if (value.length > 11) {
        value = value.slice(0, 11);
      }
      e.target.value = value;
    });
  }

  if (cnicInput) {
    cnicInput.addEventListener("input", (e) => {
      let value = e.target.value.replace(/\D/g, "");
      if (value.length > 13) {
        value = value.slice(0, 13);
      }
      if (value.length > 5) {
        value = value.slice(0, 5) + "-" + value.slice(5);
      }
      if (value.length > 13) {
        value = value.slice(0, 13) + "-" + value.slice(13);
      }
      e.target.value = value;
    });
  }

  if (photoInput && photoPreview) {
    photoInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        if (!file.type.startsWith("image/")) {
          alert("Please select an image file (JPG, PNG, etc.)");
          photoInput.value = "";
          return;
        }

        if (file.size > 2 * 1024 * 1024) {
          alert("Image size should be less than 2MB");
          photoInput.value = "";
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          const img = document.createElement("img");
          img.src = event.target.result;
          img.alt = "Photo preview";
          photoPreview.innerHTML = "";
          photoPreview.appendChild(img);
          photoPreview.classList.add("has-image");
        };
        reader.readAsDataURL(file);
      } else {
        photoPreview.innerHTML = "";
        photoPreview.classList.remove("has-image");
      }
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const fullName = document.getElementById("fullName").value.trim();
      const email = document.getElementById("email").value.trim();
      const phone = document.getElementById("phone").value.trim();
      const cnic = document.getElementById("cnic").value.trim();
      const course = document.getElementById("course").value;
      const shift = document.getElementById("shift").value;
      const address = document.getElementById("address").value.trim();
      const photo = document.getElementById("photo").files[0];

      if (!fullName || !email || !phone || !cnic || !course || !shift || !address) {
        showError("Please fill in all required fields.");
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showError("Please enter a valid email address.");
        return;
      }

      const phoneRegex = /^03\d{9}$/;
      if (!phoneRegex.test(phone)) {
        showError("Please enter a valid Pakistani phone number (03XXXXXXXXX).");
        return;
      }

      const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
      if (!cnicRegex.test(cnic)) {
        showError("Please enter CNIC in valid format: 42101-1234567-8");
        return;
      }

      const submitButton = form.querySelector('button[type="submit"]');
      const originalButtonText = submitButton.textContent;
      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";

      try {
        let photoURL = "";

        if (photo) {
          try {
            const storageRef = ref(storage, `applicants/${Date.now()}_${photo.name}`);
            await uploadBytes(storageRef, photo);
            photoURL = await getDownloadURL(storageRef);
            console.log("Photo uploaded successfully:", photoURL);
          } catch (storageError) {
            console.error("Error uploading photo:", storageError);
            showError("Error uploading photo. Please try again or submit without photo.");
            submitButton.disabled = false;
            submitButton.textContent = originalButtonText;
            return;
          }
        }

        const docRef = await addDoc(collection(db, "admissions"), {
          fullName,
          email,
          phone,
          cnic,
          course,
          shift,
          address,
          photoURL: photoURL || "No photo",
          timestamp: serverTimestamp(),
          status: "pending",
          createdAt: new Date().toISOString(),
        });

        console.log("Document written with ID: ", docRef.id);

        if (successMessage) {
          successMessage.style.display = "flex";
          successMessage.scrollIntoView({ behavior: "smooth", block: "center" });
        }

        form.reset();
        if (photoPreview) {
          photoPreview.innerHTML = "";
          photoPreview.classList.remove("has-image");
        }

        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;

        setTimeout(() => {
          if (successMessage) {
            successMessage.style.display = "none";
          }
        }, 5000);

      } catch (error) {
        console.error("Error submitting form:", error);
        
        let errorMsg = "Error submitting form. Please try again.";
        
        if (error.code === "permission-denied") {
          errorMsg = "Permission denied. Please check Firestore security rules.";
        } else if (error.code === "unavailable") {
          errorMsg = "Service unavailable. Please check your internet connection.";
        } else if (error.message) {
          errorMsg = `Error: ${error.message}`;
        }
        
        showError(errorMsg);
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
      }
    });
  }

  console.log("Firebase initialized and form ready!");
});

function showError(message) {
  alert(message);
}