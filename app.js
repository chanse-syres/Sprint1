// Necessary modules:
const express = require('express'); // Web framework for Node.js
const mongoose = require('mongoose'); // ODM library for MongoDB and Node.js
const session = require('express-session'); // Module to create sessions
const nodemailer = require('nodemailer'); // Module for sending emails
const User = require('./models/User'); // Imports the User model
const { installMedia } = require('./profile-media');
const { startVerification, verify, regenerate } = require('./account-verification');
const path = require('path'); // Incorporates the path module to provide utilities for working with file and directory paths.
const bcrypt = require('bcryptjs'); // Employs bcryptjs for hashing passwords, enhancing security by securely storing user passwords.
const saltRounds = 10; // Defines salt rounds as a constant
require('dotenv').config();

// Creates an Express application
const app = express();
const port = 3000; // Port number where the server will listen

// Middleware setup
app.use(express.urlencoded({ extended: false })); // Parse URL-encoded bodies
app.use(session({
  secret: process.env.SESSION_SECRET, // Secret key for signing the session ID cookie
  resave: false, // Do not force session to be saved back to the session store
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));

installMedia(app, User, path.join(__dirname, 'public'), [
  { route: '/upload-profile-pic', field: 'profilePic', property: 'profilePicture', legacyDir: 'uploads' },
]);

// Sets EJS as the view engine for the application
app.set('view engine', 'ejs');

// Configures Nodemaile for sending emails to users on verification
const transporter = nodemailer.createTransport({
  service: process.env.MAIL_SERVICE,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

// Defines routes for the application
// Registration route:
app.post('/register', async (req, res) => {
  // Extracts form data from the request body
  const { username, email, password, confirmPassword } = req.body;

  // Checks if passwords match
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password ||
      typeof email !== 'string' || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return res.status(400).send('Enter a username, email address and password.');
  }
  if (password !== confirmPassword) {
    return res.status(400).send('Passwords do not match.');
  }

  try {
    // Checks for existing user with the same username or email
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    
    // If user exists, sends an error response
    if (existingUser) {
      return res.status(400).send('Username or email is already registered.');
    }

    // Hashes the password before saving to database
    const hashedPassword = await bcrypt.hash(password, saltRounds); // Uses bcryptjs to hash the password

    // Creates a new user with the hashed password instead of the plain one
    const user = new User({
      username,
      email,
      password: hashedPassword // Saves the hashed password
    });
    await user.save();

    await startVerification(req, res, user, User, transporter);
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).send('Internal server error.');
  }
});

// Route for handling user login requests:
app.post('/login', async (req, res) => {
  // Extracts the username and password from the request body.
  const { username, password } = req.body;

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(401).send('Invalid username or password.');
  }
  try {
    // Attempts to find a user document in the database with the provided username.
    const user = await User.findOne({ username });
    if (!user) {
      // If the passwords do not match, returns a 401 Unauthorized status with an error message.
      return res.status(401).send('Invalid username or password.');
    }

    // Compares provided password with the hashed password in the database
    const isMatch = await bcrypt.compare(password, user.password);
    // If the passwords do not match, returns a 401 Unauthorized status with an error message.
    if (!isMatch) {
      return res.status(401).send('Invalid username or password.');
    }

    // If the password matches, proceed with login
    if (!user.emailVerifiedAt) return await startVerification(req, res, user, User, transporter);
    await regenerate(req.session);
    req.session.userId = user._id;
    req.session.username = user.username; 

    // Redirects the user to their profile page after a successful login.
    res.redirect(`/users/${encodeURIComponent(username)}`);
  } catch (error) {
     // Logs any errors to the console and returns a 500 Internal Server Error status with an error message.
    console.error('Login error:', error);
    res.status(500).send('An internal server error occurred.');
  }
});


app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    // Destroys the session, effectively logging the user out.
    if (err) {
      console.error('Logout error:', err);
      // If there is an error during logout, it is logged to the console.
      res.status(500).send('An error occurred while logging out.');
      // Sends a 500 Internal Server Error status with a message.
    } else {
      res.redirect('/index.html');
      // If logout is successful, redirect the user to the home page.
    }
  });
});


// User profile page route:
app.get('/users/:username', async (req, res) => {
  const sessionUsername = req.session.username;
  if (!sessionUsername) {
    // Redirects to the login page if there is no username in the session.
    return res.redirect('/login.html');
  }
  if (!req.session.userId) {
    // If the session does not have a user ID (user is not logged in),
    return res.redirect('/login.html');
    // Redirects to the login page.
  }
  
  try {
    const { username } = req.params;
    // Extracts the username from the URL parameters.
    const user = await User.findOne({ username: username });
    // Asynchronously finds one user in the database with the provided username.
    if (!user) {
      return res.status(404).send('User not found');
      // If no user is found, send a 404 Not Found status with a message.
    }
    res.render('userPage', { user });
    // If a user is found, render the 'userPage' template with the user's data.
  } catch (error) {
    console.error(error);
    // If an error occurs, it is logged to the console.
    res.status(500).send('Internal Server Error');
    // Sends a 500 Internal Server Error status with a message.
  }
});

app.post('/verify', async (req, res, next) => {
  try { await verify(req, res, User); }
  catch (err) { next(err); }
});

// Route for removing a user's profile picture.
app.post('/remove-profile-pic', async (req, res) => {
  if (!req.session.userId) {
    // Checks if the user is logged in by looking for a user ID in the session.
    return res.redirect('/login.html');
  }

  try {
    // Updates the user document to remove the profile picture path
    await User.findByIdAndUpdate(req.session.userId, { $unset: { profilePicture: "", profilePictureData: "" } });

    // Redirects to the user's profile page
    res.redirect(`/users/${encodeURIComponent(req.session.username)}`);
  } catch (error) {
    // Logs and responds with an error message if there's an issue removing the profile picture.
    console.error('Remove profile picture error:', error);
    res.status(500).send('An error occurred while removing the profile picture.');
  }
});

if (require.main === module) {
  mongoose.connect(process.env.LOGININFO)
    .then(() => app.listen(port, () => console.log('Server listening on port ' + port)))
    .catch(err => { console.error('MongoDB connection failed:', err.message); process.exitCode = 1; });
}

module.exports = app;
