# Deployment Steps for Cloud Functions

## Prerequisites
- Firebase CLI installed: `npm install -g firebase-tools`
- Authenticated with Firebase: `firebase login`
- Project set in Firebase CLI: `firebase use <project-id>`

## Build Functions
```bash
cd functions
npm install
npm run build
```

## Deploy to Firebase
```bash
cd functions
npm run deploy
```

Or from root:
```bash
firebase deploy --only functions
```

## Verify Deployment
```bash
firebase functions:log
```

## Testing Locally (Optional)
```bash
firebase emulators:start --only functions,auth,firestore
```

Then test user signup in the emulated app.

## Firestore Security Rules Update (Recommended)

After deployment, update your Firestore security rules to prevent client-side writes:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      // Allow users to read their own document
      allow read: if request.auth.uid == uid;
      
      // Allow Cloud Functions (service account) to write
      allow write: if false; // Cloud Function has admin access
    }
    
    // Other collections...
  }
}
```

## Rollback
If needed to rollback to client-side user creation:
1. Revert the commits
2. Restore `ensureUserExists()` in userService.ts
3. Update AuthContext.tsx to call `ensureUserExists()` again
4. Delete the Cloud Function or disable it
