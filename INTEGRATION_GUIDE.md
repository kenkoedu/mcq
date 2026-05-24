# Cloud Function Integration Guide

## What Changed
User account creation now happens via a **callable Cloud Function** instead of client-side code.

## For Developers

### How to Deploy

```bash
# 1. Build the functions
cd functions
npm install
npm run build

# 2. Deploy to Firebase
npm run deploy

# 3. Verify deployment
npm run logs
```

### How to Test Locally

```bash
# 1. Start Firebase emulator
firebase emulators:start --only functions,auth,firestore

# 2. Update your VITE environment to point to emulator
# (usually automatic if using firebase-tools)

# 3. Test signup flow in the app
```

### How It Works in Code

When a user signs in:

```typescript
// AuthContext.tsx - onAuthStateChanged triggered
if (currentUser) {
  // 1. Call Cloud Function to ensure user profile exists
  const createUserProfile = httpsCallable(functions, 'createUserProfile');
  await createUserProfile({});
  
  // 2. Fetch user data from Firestore
  const userData = await getUserData(currentUser.uid);
  setUserData(userData);
}
```

The Cloud Function (`createUserProfile`):

```typescript
// functions/src/index.ts
export const createUserProfile = functions.https.onCall(async (data, context) => {
  // 1. Verify user is authenticated
  if (!context.auth) throw error;
  
  // 2. Check if user document already exists
  if (userSnap.exists) return success;
  
  // 3. Create new user with default role "student"
  await db.collection("users").doc(uid).set(userData);
  
  return success;
});
```

## For Deployment

### Prerequisites
- Firebase CLI: `npm install -g firebase-tools`
- Authenticated: `firebase login`
- Project set: `firebase use <project-id>`

### Deploy Command
```bash
firebase deploy --only functions
```

Or from functions directory:
```bash
cd functions
npm run deploy
```

### Verify
```bash
firebase functions:log

# Should show logs like:
# User profile created for xxxx-xxxx-xxxx
```

## Troubleshooting

### Issue: Users not being created in Firestore
**Solution**: 
1. Check Cloud Function logs: `firebase functions:log`
2. Verify user is authenticated when Cloud Function is called
3. Check Firestore security rules allow Cloud Function to write

### Issue: "User must be authenticated" error
**Solution**: 
- Make sure user has completed Firebase Auth signup first
- The function cannot be called before auth.user is set

### Issue: "Deployment failed" with permission errors
**Solution**:
- Run `firebase login` again to refresh credentials
- Or add permissions to service account for Cloud Functions

## Files Modified

- `functions/src/index.ts` - Cloud Function code
- `functions/package.json` - Dependencies
- `functions/tsconfig.json` - TypeScript config
- `app/contexts/AuthContext.tsx` - Calls Cloud Function
- `firebase.json` - Functions configuration

## Rollback

If you need to revert to client-side creation:
1. Restore the old `AuthContext.tsx` from git
2. Delete or disable the Cloud Function
3. Keep `ensureUserExists()` in `userService.ts`

```bash
git checkout HEAD~1 -- app/contexts/AuthContext.tsx
firebase functions:delete createUserProfile --region us-east1
```

## Security

Recommended Firestore Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read: if request.auth.uid == uid;
      allow write: if false;  // Only Cloud Functions can write
    }
  }
}
```
