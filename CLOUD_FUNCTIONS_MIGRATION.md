# Cloud Functions Migration - User Account Creation

## Summary
Migrated user account creation from client-side to a **callable Cloud Function** for improved security and reliability.

## How It Works

1. User signs in with Firebase Auth (Google, Email, etc.)
2. Client's `AuthContext` detects the new auth user
3. `AuthContext` calls the `createUserProfile` Cloud Function
4. Cloud Function:
   - Checks if user profile already exists in Firestore
   - Creates new user document with default "student" role if needed
   - Returns success/failure response
5. Client fetches the user profile from Firestore

## Changes Made

### 1. Firebase Cloud Function
- **File**: `functions/src/index.ts`
- **Function Name**: `createUserProfile`
- **Type**: HTTPS Callable Function
- **Runtime**: Node.js 20
- **What it does**:
  - Verifies caller is authenticated
  - Creates/ensures user document in `users/{uid}` collection
  - Sets default role: "student"
  - Records creation timestamp

### 2. Client-Side Changes

#### AuthContext.tsx
- Now imports `getFunctions` and `httpsCallable` from Firebase
- Calls `createUserProfile()` Cloud Function after user authenticates
- Then fetches user data from Firestore (read-only)

#### userService.ts
- **Removed**: `ensureUserExists()` - no longer needed
- **Kept**: `getUserData()` - fetches user data
- **Kept**: `isAdmin()` - checks user role

### 3. Configuration
- **firebase.json**: Updated with functions configuration
- **functions/package.json**: Uses firebase-functions v5, firebase-admin v12
- **functions/tsconfig.json**: CommonJS module target for compatibility

## Advantages of Callable Functions

✅ **More Reliable**: No permission issues like auth triggers  
✅ **Explicit Control**: Function is called only when needed  
✅ **Better Error Handling**: Client gets immediate feedback  
✅ **Flexible**: Easy to add validation or business logic  
✅ **Testable**: Can be tested locally easily  

## Deployment

### Build
```bash
cd functions
npm install
npm run build
```

### Deploy
```bash
cd functions
npm run deploy
```

### View Logs
```bash
npm run logs
```

## Testing Locally

```bash
cd functions
npm run build
firebase emulators:start --only functions,auth,firestore
```

Then test signup in the app pointing to local emulator.

## Security Recommendations

### Firestore Rules
After deployment, update security rules to prevent client writes:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      // Allow users to read only their own profile
      allow read: if request.auth.uid == uid;
      
      // Deny all direct client writes (admin/functions only)
      allow write: if false;
    }
  }
}
```

## Rollback

If needed to revert:
1. Keep the old `ensureUserExists()` function
2. Update AuthContext to call it instead of Cloud Function
3. Delete the Cloud Function or disable it
