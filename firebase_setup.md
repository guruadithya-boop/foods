# Step-by-Step Firebase Setup Guide for Beginners

To connect your Catering Gig Platform to a live database and enable Google Login, follow this simple setup guide.

---

## 🛠️ Step 1: Create a Firebase Project
1. Open your browser and go to the [Firebase Console](https://console.firebase.google.com/).
2. Sign in with your Google account.
3. Click the **Add project** (or **Create a project**) button.
4. Enter a name for your project (e.g., `Catering-Gigs-App`) and click **Continue**.
5. You can toggle off **Google Analytics** for this project (it makes setup faster and is not needed for now).
6. Click **Create project** and wait for it to finish. Then click **Continue**.

---

## 🌐 Step 2: Register your Web App & Get API Keys
1. In the center of your project dashboard, click the web icon: **`</>`** (it looks like a code tag).
2. Enter an app nickname (e.g., `Catering Web App`).
3. Leave "Also set up Firebase Hosting..." unchecked for now.
4. Click **Register app**.
5. You will see a script block containing a `const firebaseConfig = { ... }` object. 
6. **Copy only the keys inside the object**, which look like this:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "catering-gigs-app.firebaseapp.com",
     projectId: "catering-gigs-app",
     storageBucket: "catering-gigs-app.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:12345:web:abcd"
   };
   ```
7. Open the file [config.js](config.js) in your text editor and replace the placeholder text with your copied credentials. Save the file.

---

## 🔑 Step 3: Enable Google Authentication (Google Login)
1. In the left-side menu of your Firebase Console, click on **Build** -> **Authentication**.
2. Click the **Get started** button.
3. Under the **Sign-in method** tab, click on **Google** (under the "Additional providers" list).
4. Click the **Enable** toggle switch in the top-right of the popup box.
5. Choose a **Project support email** from the dropdown menu (this will be your own Gmail address).
6. Click the **Save** button.

---

## 🗄️ Step 4: Create the Firestore Database
1. In the left-side menu of the Firebase Console, click on **Build** -> **Firestore Database**.
2. Click the **Create database** button.
3. Select your Database Location (pick the one closest to you physically) and click **Next**.
4. Select **Start in test mode**. 
   > [!NOTE]
   > Test mode allows anyone to read and write to the database. This is perfect for local development and testing, so you don't run into permission errors.
5. Click **Create** and wait a few seconds for the database to provision.

---

## 🚀 Step 5: Start testing your App!
Your database and login systems are now active. 
1. Open the [index.html](index.html) file inside a local development server or double-click it.
2. Click **Sign in with Google** to test the login!
3. Go to the Firestore Database section in Firebase, and you will see collections called `users` and `jobs` appearing automatically as you use the website!
