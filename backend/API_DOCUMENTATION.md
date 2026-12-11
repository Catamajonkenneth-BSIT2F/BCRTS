# Barangay Document Request and Tracking System (BCRTS) - Backend Technical Stack & API Documentation

This document provides a comprehensive reference of the technology stack, architectural design, and detailed API documentation for all endpoints in the BCRTS backend REST API.

---

## 1. Technology Stack

The BCRTS backend is built using a modern, robust, enterprise-grade TypeScript and Node.js ecosystem:

| Category | Technology / Library | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Core Framework** | NestJS | `v12.0.1` | Progressive Node.js framework for building scalable server-side applications |
| **Language** | TypeScript | `v6.0.2` | Strongly typed JavaScript superset for safety and maintainability |
| **Runtime Environment** | Node.js | LTS | JavaScript runtime engine |
| **Database** | MySQL | `v8.x` | Relational database management system (`barangay_document_db`) |
| **ORM** | TypeORM | `v1.1.3` / `@nestjs/typeorm v12.0.3` | Object-Relational Mapper for database entity modeling and migrations |
| **Authentication** | Passport.js & JWT | `@nestjs/jwt v12.0.5`, `passport-jwt v4.0.1` | Token-based stateless authentication and strategy guarding |
| **Password Hashing** | bcryptjs | `v3.0.3` | Secure cryptographic password hashing |
| **Security Middleware** | Helmet | `v8.3.0` | Secures HTTP headers against common web vulnerabilities (XSS, clickjacking, etc.) |
| **CORS** | Express CORS | Built-in / Configurable | Cross-Origin Resource Sharing control |
| **Validation & Transformation** | `class-validator` & `class-transformation` | `v0.15.1` / `v0.5.1` | DTO payload validation and object sanitization via NestJS ValidationPipe |
| **API Documentation** | NestJS Swagger | `@nestjs/swagger v12.1.3` | OpenAPI interactive documentation generator (`/docs`) |
| **Configuration** | `@nestjs/config` | `v12.1.1` | Environment variable management via `.env` |
| **Testing Suite** | Vitest & Supertest | `vitest v4.1.2`, `supertest v7.0.0` | Unit and End-to-End (E2E) testing |
| **Linting & Formatting** | Oxlint & Prettier | `oxlint v1.58.0`, `prettier v3.4.2` | Code quality enforcement and formatting |

---

## 2. Architecture & Design Patterns

- **Modular Architecture:** Organized into distinct feature modules (`AuthModule`, `UsersModule`, `DocumentTypesModule`, `DocumentRequestsModule`, `RequestStatusHistoryModule`, `NotificationsModule`).
- **Global Validation Pipe:** Configured with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true` to reject unknown payload properties and auto-transform request types.
- **Global Exception Filter (`HttpExceptionFilter`):** Standardizes all error responses into a consistent JSON envelope containing `success`, `statusCode`, `message`, `errors`, and `timestamp`.
- **Role-Based Access Control (RBAC):** Guarded endpoints enforce role permissions (`Resident`, `Staff`, `Admin`) via `JwtAuthGuard` and `RolesGuard`.
- **Database Relations:** TypeORM entities enforce strict foreign keys, cascading deletions where appropriate, and relational associations across users, document types, requests, history logs, and notifications.

---

## 3. General API Specifications

- **Base URL:** `http://localhost:3000/api/v1`
- **Interactive Swagger UI:** `http://localhost:3000/docs`
- **Content-Type:** `application/json` for all request bodies and JSON responses.
- **Authentication Header:**
  ```http
  Authorization: Bearer <JWT_ACCESS_TOKEN>
  ```

### Standard Success Response Envelope
Successful responses return resource objects, arrays, or status codes directly (or HTTP `204 No Content` for deletions).

### Standard Error Response Envelope
All error responses (400, 401, 403, 404, 500) follow this unified structure:
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    "email must be an email"
  ],
  "timestamp": "2026-12-11T00:00:00.000Z"
}
```

---

## 4. Detailed API Endpoints Reference

---

### Module 1: System / App

#### 1.1 Root Greeting
- **Endpoint:** `GET /`
- **Description:** Returns a welcome greeting or health check message from the application service.
- **Authentication:** Public (No token required)
- **Request Headers:** None required.
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  "Welcome to Barangay Document Request and Tracking System API"
  ```
- **Error Responses:**
  - `500 Internal Server Error`: Server failure.

---

### Module 2: Authentication (`/api/v1/auth`)

#### 2.1 Register Resident Account
- **Endpoint:** `POST /auth/register`
- **Description:** Registers a new user account with the `Resident` role.
- **Authentication:** Public
- **Request Headers:**
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "fullName": "Juan Dela Cruz",
    "email": "juan@example.com",
    "password": "SecurePassword123!",
    "contactNumber": "09123456789"
  }
  ```
  *Validation Rules:*
  - `fullName`: String, required, max 100 characters.
  - `email`: Valid email string, max 150 characters.
  - `password`: String, min 12 characters, max 72 characters.
  - `contactNumber`: String, optional, max 20 characters.
- **Success Response (`201 Created`):**
  ```json
  {
    "id": 1,
    "fullName": "Juan Dela Cruz",
    "email": "juan@example.com",
    "role": "Resident",
    "contactNumber": "09123456789",
    "createdAt": "2026-12-11T08:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Validation failure (e.g., password too short, invalid email).
  - `409 Conflict`: Email already exists.

---

#### 2.2 User Login
- **Endpoint:** `POST /auth/login`
- **Description:** Authenticates user credentials and returns a signed JWT access token and user profile.
- **Authentication:** Public
- **Request Headers:**
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "email": "juan@example.com",
    "password": "SecurePassword123!"
  }
  ```
  *Validation Rules:*
  - `email`: Valid email string, required.
  - `password`: String, required.
- **Success Response (`200 OK`):**
  ```json
  {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "fullName": "Juan Dela Cruz",
      "email": "juan@example.com",
      "role": "Resident"
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Missing or invalid fields.
  - `401 Unauthorized`: Invalid email or password.

---

#### 2.3 Get Current User Profile
- **Endpoint:** `GET /auth/me`
- **Description:** Retrieves the profile details of the currently authenticated user based on the JWT token.
- **Authentication:** Protected (Requires JWT Bearer Token)
- **Request Headers:**
  - `Authorization: Bearer <JWT_ACCESS_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "fullName": "Juan Dela Cruz",
    "email": "juan@example.com",
    "role": "Resident",
    "contactNumber": "09123456789",
    "createdAt": "2026-12-11T08:00:00.000Z",
    "updatedAt": "2026-12-11T08:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Missing or expired/invalid token.

---

### Module 3: Users (`/api/v1/users`)

#### 3.1 Retrieve All Users
- **Endpoint:** `GET /users`
- **Description:** Retrieves a list of all registered users in the system.
- **Authentication:** Protected (Admin role required)
- **Request Headers:**
  - `Authorization: Bearer <ADMIN_JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "fullName": "Admin User",
      "email": "admin@barangay.gov",
      "role": "Admin",
      "contactNumber": "09999999999",
      "createdAt": "2026-12-11T08:00:00.000Z"
    },
    {
      "id": 2,
      "fullName": "Juan Dela Cruz",
      "email": "juan@example.com",
      "role": "Resident",
      "contactNumber": "09123456789",
      "createdAt": "2026-12-11T08:05:00.000Z"
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Insufficient permissions (non-admin user).

---

#### 3.2 Retrieve User by ID
- **Endpoint:** `GET /users/:id`
- **Description:** Retrieves details of a specific user. Administrators and Staff can view any user; Residents can view only their own profile.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): User ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 2,
    "fullName": "Juan Dela Cruz",
    "email": "juan@example.com",
    "role": "Resident",
    "contactNumber": "09123456789",
    "createdAt": "2026-12-11T08:05:00.000Z",
    "updatedAt": "2026-12-11T08:05:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Attempting to view another user's profile as a Resident.
  - `404 Not Found`: User not found.

---

#### 3.3 Create User
- **Endpoint:** `POST /users`
- **Description:** Creates a new user account with a specified role (Resident, Staff, or Admin).
- **Authentication:** Protected (Admin role required)
- **Request Headers:**
  - `Authorization: Bearer <ADMIN_JWT_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "fullName": "Maria Santos",
    "email": "maria@barangay.gov",
    "password": "StaffPassword123!",
    "role": "Staff",
    "contactNumber": "09187654321"
  }
  ```
  *Validation Rules:*
  - `fullName`: String, required, max 100 chars.
  - `email`: Valid email, required, max 150 chars.
  - `password`: String, 12-72 chars, required.
  - `role`: Enum (`Resident`, `Staff`, `Admin`), required.
  - `contactNumber`: String, optional, max 20 chars.
- **Success Response (`201 Created`):**
  ```json
  {
    "id": 3,
    "fullName": "Maria Santos",
    "email": "maria@barangay.gov",
    "role": "Staff",
    "contactNumber": "09187654321",
    "createdAt": "2026-12-11T09:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Validation failure.
  - `401 Unauthorized`: Missing or invalid token.
  - `403 Forbidden`: Non-admin access.
  - `409 Conflict`: Email already exists.

---

#### 3.4 Update User
- **Endpoint:** `PATCH /users/:id`
- **Description:** Updates user details, password, or role. Admins can update any user; users can update their own profile.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): User ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "fullName": "Juan Updated Dela Cruz",
    "contactNumber": "09111222333"
  }
  ```
  *Validation Rules (all optional):*
  - `fullName`: String, max 100 chars.
  - `email`: Valid email, max 150 chars.
  - `password`: String, 12-72 chars.
  - `role`: Enum (`Resident`, `Staff`, `Admin`).
  - `contactNumber`: String, max 20 chars.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 2,
    "fullName": "Juan Updated Dela Cruz",
    "email": "juan@example.com",
    "role": "Resident",
    "contactNumber": "09111222333",
    "updatedAt": "2026-12-11T09:30:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Invalid payload.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Unauthorized to modify this user.
  - `404 Not Found`: User not found.

---

#### 3.5 Delete User
- **Endpoint:** `DELETE /users/:id`
- **Description:** Deletes a user account from the system.
- **Authentication:** Protected (Admin role required)
- **Path Parameters:**
  - `id` (integer): User ID.
- **Request Headers:**
  - `Authorization: Bearer <ADMIN_JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`204 No Content`):**
  - Empty response body.
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Non-admin access.
  - `404 Not Found`: User not found.

---

### Module 4: Document Types (`/api/v1/document-types`)

#### 4.1 Retrieve All Document Types
- **Endpoint:** `GET /document-types`
- **Description:** Retrieves all document types. Residents see only available document types (`isAvailable: true`); Staff and Admins see all document types (including unavailable ones).
- **Authentication:** Protected (JWT Bearer Token)
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "documentName": "Barangay Clearance",
      "description": "Official clearance for employment, ID, or legal purposes",
      "isAvailable": true,
      "createdAt": "2026-12-11T08:00:00.000Z"
    },
    {
      "id": 2,
      "documentName": "Certificate of Indigency",
      "description": "Certification for financial assistance or medical aid",
      "isAvailable": true,
      "createdAt": "2026-12-11T08:00:00.000Z"
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.

---

#### 4.2 Retrieve Document Type by ID
- **Endpoint:** `GET /document-types/:id`
- **Description:** Retrieves a specific document type by ID.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): Document Type ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "documentName": "Barangay Clearance",
    "description": "Official clearance for employment, ID, or legal purposes",
    "isAvailable": true,
    "createdAt": "2026-12-11T08:00:00.000Z",
    "updatedAt": "2026-12-11T08:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `404 Not Found`: Document type not found.

---

#### 4.3 Create Document Type
- **Endpoint:** `POST /document-types`
- **Description:** Creates a new barangay document type.
- **Authentication:** Protected (Staff or Admin roles required)
- **Request Headers:**
  - `Authorization: Bearer <STAFF_OR_ADMIN_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "documentName": "Certificate of Residency",
    "description": "Certifies residency status within the barangay",
    "isAvailable": true
  }
  ```
  *Validation Rules:*
  - `documentName`: String, required, max 100 chars.
  - `description`: String, optional, max 255 chars.
  - `isAvailable`: Boolean, optional (defaults to true).
- **Success Response (`201 Created`):**
  ```json
  {
    "id": 3,
    "documentName": "Certificate of Residency",
    "description": "Certifies residency status within the barangay",
    "isAvailable": true,
    "createdAt": "2026-12-11T10:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Validation failure.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Insufficient role permissions.

---

#### 4.4 Update Document Type
- **Endpoint:** `PATCH /document-types/:id`
- **Description:** Updates document type details or availability status.
- **Authentication:** Protected (Staff or Admin roles required)
- **Path Parameters:**
  - `id` (integer): Document Type ID.
- **Request Headers:**
  - `Authorization: Bearer <STAFF_OR_ADMIN_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "isAvailable": false
  }
  ```
  *Validation Rules (all optional):*
  - `documentName`: String, max 100 chars.
  - `description`: String, max 255 chars.
  - `isAvailable`: Boolean.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 3,
    "documentName": "Certificate of Residency",
    "description": "Certifies residency status within the barangay",
    "isAvailable": false,
    "updatedAt": "2026-12-11T10:30:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Invalid payload.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Insufficient permissions.
  - `404 Not Found`: Document type not found.

---

#### 4.5 Delete Document Type
- **Endpoint:** `DELETE /document-types/:id`
- **Description:** Deletes a document type from the system.
- **Authentication:** Protected (Admin role required)
- **Path Parameters:**
  - `id` (integer): Document Type ID.
- **Request Headers:**
  - `Authorization: Bearer <ADMIN_JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`204 No Content`):**
  - Empty response body.
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Non-admin access.
  - `404 Not Found`: Document type not found.

---

### Module 5: Document Requests (`/api/v1/document-requests`)

#### 5.1 Retrieve All Document Requests
- **Endpoint:** `GET /document-requests`
- **Description:** Retrieves document requests. Residents see only their own requests; Staff and Admins see all requests across all residents. Supports optional status filtering.
- **Authentication:** Protected (JWT Bearer Token)
- **Query Parameters:**
  - `status` (string, optional): Filter by status (`Pending`, `Processing`, `Approved`, `Released`).
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "residentId": 2,
      "documentTypeId": 1,
      "purpose": "Employment requirement",
      "status": "Pending",
      "remarks": null,
      "createdAt": "2026-12-11T11:00:00.000Z",
      "documentType": {
        "id": 1,
        "documentName": "Barangay Clearance"
      },
      "resident": {
        "id": 2,
        "fullName": "Juan Dela Cruz",
        "email": "juan@example.com"
      }
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.

---

#### 5.2 Retrieve Document Request by ID
- **Endpoint:** `GET /document-requests/:id`
- **Description:** Retrieves a specific document request by ID. Residents can view only their own requests; Staff and Admins can view any request.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): Document Request ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "residentId": 2,
    "documentTypeId": 1,
    "purpose": "Employment requirement",
    "status": "Pending",
    "remarks": null,
    "createdAt": "2026-12-11T11:00:00.000Z",
    "updatedAt": "2026-12-11T11:00:00.000Z",
    "documentType": {
      "id": 1,
      "documentName": "Barangay Clearance"
    },
    "resident": {
      "id": 2,
      "fullName": "Juan Dela Cruz",
      "email": "juan@example.com"
    }
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Accessing another resident's request.
  - `404 Not Found`: Request not found.

---

#### 5.3 Submit Document Request
- **Endpoint:** `POST /document-requests`
- **Description:** Submits a new document request as a resident. Automatically creates an initial status history record and notification.
- **Authentication:** Protected (Resident role required)
- **Request Headers:**
  - `Authorization: Bearer <RESIDENT_JWT_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "documentTypeId": 1,
    "purpose": "Local employment application at XYZ Corp"
  }
  ```
  *Validation Rules:*
  - `documentTypeId`: Positive integer, required (must reference an active, available document type).
  - `purpose`: String, required, max 255 chars.
- **Success Response (`201 Created`):**
  ```json
  {
    "id": 1,
    "residentId": 2,
    "documentTypeId": 1,
    "purpose": "Local employment application at XYZ Corp",
    "status": "Pending",
    "remarks": null,
    "createdAt": "2026-12-11T11:15:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Validation failure or document type not available.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Non-resident access.
  - `404 Not Found`: Document type does not exist.

---

#### 5.4 Update Document Request Status
- **Endpoint:** `PATCH /document-requests/:id`
- **Description:** Updates the status of a document request (e.g., `Pending` -> `Processing` -> `Approved` -> `Released`) and optional staff remarks. Automatically records status history and dispatches notifications.
- **Authentication:** Protected (Staff or Admin roles required)
- **Path Parameters:**
  - `id` (integer): Document Request ID.
- **Request Headers:**
  - `Authorization: Bearer <STAFF_OR_ADMIN_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "status": "Approved",
    "remarks": "Your clearance has been approved and ready for pickup."
  }
  ```
  *Validation Rules:*
  - `status`: Enum (`Pending`, `Processing`, `Approved`, `Released`), required.
  - `remarks`: String, optional, max 255 chars.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "residentId": 2,
    "documentTypeId": 1,
    "purpose": "Local employment application at XYZ Corp",
    "status": "Approved",
    "remarks": "Your clearance has been approved and ready for pickup.",
    "updatedAt": "2026-12-11T12:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Invalid status transition or payload.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Insufficient role permissions.
  - `404 Not Found`: Document request not found.

---

#### 5.5 Delete Document Request
- **Endpoint:** `DELETE /document-requests/:id`
- **Description:** Deletes a document request from the system.
- **Authentication:** Protected (Admin role required)
- **Path Parameters:**
  - `id` (integer): Document Request ID.
- **Request Headers:**
  - `Authorization: Bearer <ADMIN_JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`204 No Content`):**
  - Empty response body.
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Non-admin access.
  - `404 Not Found`: Document request not found.

---

### Module 6: Request Status History (`/api/v1`)

#### 6.1 Retrieve All Status History Logs
- **Endpoint:** `GET /request-status-history`
- **Description:** Retrieves all status audit history records. Residents see logs only for their own requests; Staff and Admins see all logs. Supports optional `?requestId=` filtering.
- **Authentication:** Protected (JWT Bearer Token)
- **Query Parameters:**
  - `requestId` (integer, optional): Filter history by document request ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "documentRequestId": 1,
      "status": "Pending",
      "changedByUserId": 2,
      "remarks": "Request submitted",
      "createdAt": "2026-12-11T11:15:00.000Z"
    },
    {
      "id": 2,
      "documentRequestId": 1,
      "status": "Approved",
      "changedByUserId": 3,
      "remarks": "Approved by staff",
      "createdAt": "2026-12-11T12:00:00.000Z"
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.

---

#### 6.2 Retrieve Status History Record by ID
- **Endpoint:** `GET /request-status-history/:id`
- **Description:** Retrieves a specific status history entry by ID.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): History record ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "documentRequestId": 1,
    "status": "Pending",
    "changedByUserId": 2,
    "remarks": "Request submitted",
    "createdAt": "2026-12-11T11:15:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Unauthorized access to another resident's history.
  - `404 Not Found`: History record not found.

---

#### 6.3 Retrieve Status History by Document Request ID
- **Endpoint:** `GET /document-requests/:id/history`
- **Description:** Retrieves the complete audit history timeline for a specific document request.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): Document Request ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "documentRequestId": 1,
      "status": "Pending",
      "changedByUserId": 2,
      "remarks": "Request submitted",
      "createdAt": "2026-12-11T11:15:00.000Z"
    },
    {
      "id": 2,
      "documentRequestId": 1,
      "status": "Approved",
      "changedByUserId": 3,
      "remarks": "Approved by staff",
      "createdAt": "2026-12-11T12:00:00.000Z"
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Accessing history of another resident's request.
  - `404 Not Found`: Document request not found.

---

### Module 7: Notifications (`/api/v1`)

#### 7.1 Retrieve All Notifications
- **Endpoint:** `GET /notifications`
- **Description:** Retrieves notifications for the current user. Residents see only their own notifications; Staff and Admins see all notifications.
- **Authentication:** Protected (JWT Bearer Token)
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "requestId": 1,
      "userId": 2,
      "channel": "Email",
      "message": "Your document request #1 status has been updated to Approved.",
      "isRead": false,
      "createdAt": "2026-12-11T12:00:00.000Z"
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.

---

#### 7.2 Retrieve Notification by ID
- **Endpoint:** `GET /notifications/:id`
- **Description:** Retrieves a specific notification by ID.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): Notification ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "requestId": 1,
    "userId": 2,
    "channel": "Email",
    "message": "Your document request #1 status has been updated to Approved.",
    "isRead": false,
    "createdAt": "2026-12-11T12:00:00.000Z"
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Accessing another user's notification.
  - `404 Not Found`: Notification not found.

---

#### 7.3 Create Notification (Manual Dispatch)
- **Endpoint:** `POST /notifications`
- **Description:** Manually creates and dispatches a notification to a user regarding a request.
- **Authentication:** Protected (Staff or Admin roles required)
- **Request Headers:**
  - `Authorization: Bearer <STAFF_OR_ADMIN_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "requestId": 1,
    "userId": 2,
    "channel": "SMS",
    "message": "Reminder: Please claim your Barangay Clearance at the hall."
  }
  ```
  *Validation Rules:*
  - `requestId`: Positive integer, required.
  - `userId`: Positive integer, required.
  - `channel`: Enum (`Email`, `SMS`), required.
  - `message`: String, required, max 255 chars.
- **Success Response (`201 Created`):**
  ```json
  {
    "id": 2,
    "requestId": 1,
    "userId": 2,
    "channel": "SMS",
    "message": "Reminder: Please claim your Barangay Clearance at the hall.",
    "isRead": false,
    "createdAt": "2026-12-11T12:30:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Validation failure.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Insufficient permissions.

---

#### 7.4 Update Notification Read Status
- **Endpoint:** `PATCH /notifications/:id`
- **Description:** Updates the read status (`isRead`) of a notification.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): Notification ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "isRead": true
  }
  ```
  *Validation Rules:*
  - `isRead`: Boolean, required.
- **Success Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "requestId": 1,
    "userId": 2,
    "channel": "Email",
    "message": "Your document request #1 status has been updated to Approved.",
    "isRead": true,
    "createdAt": "2026-12-11T12:00:00.000Z",
    "updatedAt": "2026-12-11T12:45:00.000Z"
  }
  ```
- **Error Responses:**
  - `400 Bad Request`: Invalid payload.
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Modifying another user's notification.
  - `404 Not Found`: Notification not found.

---

#### 7.5 Delete Notification
- **Endpoint:** `DELETE /notifications/:id`
- **Description:** Deletes a notification from the system.
- **Authentication:** Protected (Admin role required)
- **Path Parameters:**
  - `id` (integer): Notification ID.
- **Request Headers:**
  - `Authorization: Bearer <ADMIN_JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`204 No Content`):**
  - Empty response body.
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Non-admin access.
  - `404 Not Found`: Notification not found.

---

#### 7.6 Retrieve Notifications by Document Request ID
- **Endpoint:** `GET /document-requests/:id/notifications`
- **Description:** Retrieves all notifications associated with a specific document request.
- **Authentication:** Protected (JWT Bearer Token)
- **Path Parameters:**
  - `id` (integer): Document Request ID.
- **Request Headers:**
  - `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:** None.
- **Success Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "requestId": 1,
      "userId": 2,
      "channel": "Email",
      "message": "Your document request #1 status has been updated to Approved.",
      "isRead": true,
      "createdAt": "2026-12-11T12:00:00.000Z"
    }
  ]
  ```
- **Error Responses:**
  - `401 Unauthorized`: Unauthenticated.
  - `403 Forbidden`: Accessing notifications of another resident's request.
  - `404 Not Found`: Document request not found.

---

## Summary

This comprehensive documentation covers every technical stack component, architectural detail, and API endpoint implemented in the BCRTS backend, ensuring complete transparency and ease of integration for frontend clients and administrators.
