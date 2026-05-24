import { doc, getDoc } from "firebase/firestore";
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
 * Check if user has admin role
 */
export const isAdmin = (userData: UserData | null): boolean => {
  return userData?.role === "admin";
};
