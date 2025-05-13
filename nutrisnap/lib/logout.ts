import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";

export const logout = async () => {
  await signOut(auth);
  document.cookie = "token=; path=/; max-age=0"; // Clear JWT cookie
};
