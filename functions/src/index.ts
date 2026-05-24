import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

let db: FirebaseFirestore.Firestore;

function getDb() {
  if (!db) {
    admin.initializeApp();
    db = admin.firestore();
  }
  return db;
}

interface UserData {
  uid: string;
  email: string;
  role: "student" | "admin";
  createdAt: number;
  displayName: string;
}

/**
 * Callable function to create user profile on signup
 * Called from client after Firebase Auth signup
 */
export const createUserProfile = functions.https.onCall(async (data, context) => {
  // Verify user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "User must be authenticated");
  }

  const uid = context.auth.uid;
  const email = context.auth.token.email || "";
  const displayName = context.auth.token.name || email.split("@")[0] || "User";

  try {
    const database = getDb();
    
    // Check if user already exists
    const userRef = database.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (userSnap.exists) {
      functions.logger.info(`User profile already exists for ${uid}`);
      return { success: true, message: "User profile already exists" };
    }

    // Create new user profile
    const userData: UserData = {
      uid,
      email,
      role: "student",
      createdAt: Date.now(),
      displayName,
    };

    await userRef.set(userData);
    functions.logger.info(`User profile created for ${uid}`);

    return { success: true, message: "User profile created successfully" };
  } catch (error) {
    functions.logger.error(`Error creating user profile for ${uid}:`, error);
    throw new functions.https.HttpsError(
      "internal",
      "Failed to create user profile",
      error as Error
    );
  }
});
