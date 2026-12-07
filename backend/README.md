# Barangay Document Request and Tracking System (BCRTS)

## Overview

The Barangay Document Request and Tracking System is a web-based information system and secure REST API backend built for ITEC 116 (Systems Integration and Architecture 2). It allows residents to submit document requests online and monitor their progress, while empowering barangay staff and administrators to process requests, manage document types, and oversee user accounts securely.

## Technology Stack

- **Backend Framework:** NestJS (v12) with TypeScript (Node.js)
- **Database:** MySQL
- **ORM:** TypeORM
- **Authentication & Security:** JSON Web Token (JWT), Passport.js, bcryptjs, Helmet, CORS
- **Validation:** class-validator & class-transformation
- **API Documentation:** Swagger / OpenAPI (`/docs`)
- **Testing:** Vitest & Supertest

## Main Features & Modules

1. **Authentication Module:** Public registration (`Resident`), login (returning signed JWT), protected profile retrieval (`/auth/me`).
2. **Users Module:** Administrative user management, account creation, role assignment (`Resident`, `Staff`, `Admin`), and profile updates with password hashing.
3. **Document Types Module:** Management of available barangay documents (Barangay Clearance, Certificate of Residency, Certificate of Indigency, etc.) with availability toggles and safety checks.
4. **Document Requests Module:** Resident request submission, staff/admin status updates (Pending -> Processing -> Approved -> Released) enforced by strict state transitions and database transactions.
5. **Request Status History Module:** Automated audit trails of request status changes with responsible users and timestamps.
6. **Notifications Module:** In-app notification tracking associated with residents and request status updates.

## Database Schema

Database name: `barangay_document_db`
Tables:
- `users`
- `document_types`
- `document_requests`
- `request_status_history`
- `notifications`

## Installation and Local Development

1. Ensure Node.js (LTS) and MySQL are installed.
2. Clone the repository and navigate to the backend directory:
   ```bash
   cd backend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create the MySQL database:
   ```sql
   CREATE DATABASE barangay_document_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
5. Configure environment variables in `.env` (copy from `.env.example`):
   - Set `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`
   - Set `JWT_SECRET`
6. Run the application in development mode:
   ```bash
   npm run start:dev
   ```
7. Access Swagger API documentation at:
   `http://localhost:3000/docs`

## Testing

```bash
# Run unit tests
npm run test

# Run e2e tests
npm run test:e2e
```

## API Base URL

`http://localhost:3000/api/v1`

## License

UNLICENSED
