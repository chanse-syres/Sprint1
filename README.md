# Sprint1

Sprint1 is an early stage blog web application I built with Node.js, Express, MongoDB, and EJS.

At this stage, the project is focused on the account system more than the blog content itself. I wanted to build out the core user flow first: registration, login, email verification, session handling, secure password storage, and profile customization through profile picture uploads.

This project gave me hands-on experience connecting a server, database, templating engine, authentication logic, and file uploads into one working application.

## Current functionality

Right now, users can:

- register for an account
- log in with their credentials
- verify their account through a code sent by email
- access a personalized profile page
- upload or remove a profile picture

Passwords are hashed before being stored, and session state is used to keep track of logged-in users.

## Tech used

- Node.js
- Express
- MongoDB Atlas
- Mongoose
- EJS
- express-session
- bcrypt / bcryptjs
- Nodemailer
- Multer
- dotenv
- HTML
- CSS

## Why I built it

I built this project to get more experience with full-stack web development fundamentals.

Instead of only making static pages, I wanted to build something that handled real application behavior: user accounts, backend routes, database persistence, email-based verification, protected profile access, and media uploads.

## Running the project locally

Clone the repository:

```bash
git clone https://github.com/chanse-syres/Sprint1.git
cd Sprint1
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root and add your environment variables:

```env
SESSION_SECRET=your_session_secret
LOGININFO=your_mongodb_connection_string
MAIL_SERVICE=your_email_service
MAIL_USER=your_email_address
MAIL_PASS=your_email_password_or_app_password
```

Start the server:

```bash
node app.js
```

Then open:

```bash
http://localhost:3000
```

## Project notes

This is still an early sprint version of the project, so the blog side is minimal right now. The main work in this version is around authentication, account flow, and profile features.

A few things worth noting:

- email verification depends on valid mail credentials in the `.env` file
- uploaded profile pictures are stored through Multer
- MongoDB is used for user storage
- profile pages are rendered dynamically with EJS

## What I worked on in this project

Some of the main pieces I implemented or worked through include:

- building an Express server and route structure
- connecting the app to MongoDB with Mongoose
- creating a user model for account data
- hashing passwords before saving them
- handling login with session-based authentication
- sending verification emails with Nodemailer
- rendering user profile data with EJS
- uploading and removing profile pictures

## Next steps

If I continue developing this project, the next improvements would likely be:

- adding actual blog post creation and editing
- improving the UI and overall styling
- adding better validation and error handling
- expanding account settings and profile editing
- improving security and production readiness
- adding tests

## Author

**Chanse Syres**

This project reflects part of my software engineering and web development practice, especially around authentication, backend logic, database integration, and building a working full-stack application from scratch.


## Account verification and profile images

Use Node.js 20.19 or newer. Configure a deliverable `MAIL_USER` and the existing mail and session settings before starting the application. New accounts and existing accounts without a verification date must confirm the email address on record before creating an authenticated session. Sign in with the existing password to request another code. Codes expire after ten minutes and allow five attempts. Requests within one minute reuse the existing email.

Profile images accept JPEG, PNG or WebP up to 4 MiB and 16 megapixels. The application decodes the image and saves a resized WebP in MongoDB. Keep the previous public upload directories for users whose profiles still reference legacy files. Express reads and converts those files through the image handler. The first `npm test` downloads and caches a MongoDB test binary. The suite uses a temporary loopback database and an in-memory mail transport.
