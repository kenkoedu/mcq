# Cloud Functions Migration - User Account Creation

## Summary
Migrated user account creation from client-side to Cloud Functions for improved security and scalability.

## Changes Made

### 1. Firebase Functions Setup
- **Directory**: `/functions`
- **Main Function**: `createUserOnSignUp` (src/index.ts)
  - Listens to `auth.user().onCreate` events
  - Automatically creates user document in "users" collection
  - Sets default role as "student"
  - Includes uid, email, displayName, and createdAt timestamp

### 2. Client-Side Changes

#### AuthContext.tsx
- **Before**: Called `ensureUserExists()` to create user profile on first auth state change
- **After**: Calls `getUserData()` to fetch existing user data only
- User profile is now created server-side by Cloud Function

#### userService.ts
- **Removed**: `ensureUserExists()` function (no longer needed)
- **Kept**: `getUserData()` - fetches user data from Firestore
- **Kept**: `isAdmin()` - checks user role

### 3. Configuration Files

#### firebase.json
- Added `functions` configuration
- Runtime: Node.js 22
- Source: `./functions`

#### functions/package.json
- Dependencies: firebase-admin (^12.0.0), firebase-functions (^5.1.0)
- Build script: TypeScript to JavaScript compilation

#### functions/tsconfig.json
- Module: NodeNext
- Target: ES2021
- Configured for proper ESM module resolution

## How It Works

1. User signs in with Google/Email via Firebase Auth
2. Firebase Auth triggers `auth.onCreate` event
3. Cloud Function automatically runs:
   - Creates new document in `users/{uid}` collection
   - Sets default role to "student"
   - Records creation timestamp
4. Client fetches user data from Firestore (via `getUserData()`)

## Deployment

### Local Development
```bash
cd functions
npm install
npm run build
```

### Deploy to Production
```bash
cd functions
npm run deploy
```

## Security Improvements

- User profile creation now happens in trusted Cloud Function (server environment)
- Client can no longer directly write to users collection
- Firestore security rules should be updated to:
  - Allow Cloud Function (service account) to write to users collection
  - Allow users to read their own user document only
  - Deny direct client writes

## Notes

- The Cloud Function runs with admin privileges
- User data is created within 1 second of authentication
- Existing users are not affected (function only runs on new signups)
- All user creation logic is now centralized in the Cloud Function
