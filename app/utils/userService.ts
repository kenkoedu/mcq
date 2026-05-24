import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "~/firebaseConfig";

export interface UserData {
  uid: string;
  email: string;
  role: "student" | "admin";
  createdAt?: number;
  displayName?: string;
}

/**
 * Get user data from the users collection
 */
export const getUserData = async (uid: string): Promise<UserData | null> => {
  try {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return userSnap.data() as UserData;
    }
    return null;
  } catch (err) {
    console.error(`Error fetching user ${uid}:`, err);
    throw new Error(`Failed to fetch user data: ${err instanceof Error ? err.message : String(err)}`);
  }
};

/**
 * Create or update user in the users collection
 * If user doesn't exist, create with role "student"
 */
export const ensureUserExists = async (
  uid: string,
  email: string,
  displayName?: string
): Promise<UserData> => {
  try {
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      // User already exists, return existing data
      return userSnap.data() as UserData;
    }

    // User doesn't exist, create new user with "student" role
    const newUser: UserData = {
      uid,
      email,
      role: "student",
      createdAt: Date.now(),
      displayName: displayName || email.split("@")[0],
    };

    await setDoc(userRef, newUser);
    return newUser;
  } catch (err) {
    console.error(`Error ensuring user ${uid} exists:`, err);
    throw new Error(`Failed to ensure user exists: ${err instanceof Error ? err.message : String(err)}`);
  }
};

/**
 * Check if user has admin role
 */
export const isAdmin = (userData: UserData | null): boolean => {
  return userData?.role === "admin";
};
