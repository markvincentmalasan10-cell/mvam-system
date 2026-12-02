# Information Management System

A simple Node.js, Express, MongoDB, and Mongoose app for managing student and teacher records.

## Features

- Add, view, edit, and delete students and teachers
- Search, filter, sort, and paginate records
- Upload an optional photo for each record
- Admin login and logout

## Run locally

1. Install Node.js and start MongoDB.
2. In this project folder, run `npm install`.
3. Create a `.env` file:

   ```env
   PORT=3000
   MONGO_URI=mongodb://127.0.0.1:27017/student_management
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=admin123
   ```

4. Run `npm start`.
5. Open `http://localhost:3000` and log in with the credentials in `.env`.

The student page is at `/` and the teacher page is at `/teachers.html`. Login sessions are stored in server memory, so restarting the server signs everyone out.


## API

Log in first with `POST /api/login` and a JSON body such as:

```json
{ "username": "admin", "password": "admin123" }
```

Keep the login cookie when making other requests. In Postman, use the same session. Log out with `POST /api/logout`.

| Method | Students | Teachers | Purpose |
|---|---|---|---|
| GET | `/api/students` | `/api/teachers` | List records |
| GET | `/api/students/:id` | `/api/teachers/:id` | View one record |
| POST | `/api/students` | `/api/teachers` | Add a record |
| PUT | `/api/students/:id` | `/api/teachers/:id` | Update a record |
| DELETE | `/api/students/:id` | `/api/teachers/:id` | Delete a record |

Example student body:

```json
{ "name": "Juan Dela Cruz", "email": "juan@example.com", "course": "BSIT", "yearLevel": 2 }
```

Example teacher body:

```json
{ "name": "Maria Santos", "email": "maria@example.com", "department": "Computing", "subject": "Programming" }
```

## Main files

- `app.js` starts Express and registers routes.
- `routes/` defines the API endpoints and login.
- `controllers/` contains student and teacher CRUD logic.
- `models/` defines MongoDB record fields.
- `public/` contains the pages, JavaScript, CSS, and images.

## Author

Neriss Mangaliag
