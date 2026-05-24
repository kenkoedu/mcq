import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

interface UserData {
  uid: string;
  email: string;
  role: "student" | "admin";
  createdAt: number;
  displayName: string;
}

export const createUserOnSignUp = functions.auth.user().onCreate(async (user) => {
  try {
    const userData: UserData = {
      uid: user.uid,
      email: user.email || "",
      role: "student",
      createdAt: Date.now(),
      displayName: user.displayName || user.email?.split("@")[0] || "User",
    };

    await db.collection("users").doc(user.uid).set(userData);

    functions.logger.info(`User profile created for ${user.uid}`, { structuredData: true });
  } catch (error) {
    functions.logger.error(`Error creating user profile for ${user.uid}:`, error);
    throw new functions.https.HttpsError("internal", "Failed to create user profile");
  }
});
