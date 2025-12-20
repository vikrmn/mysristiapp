// store/useUserStore.ts
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  deleteUser as firebaseDeleteUser,
} from "firebase/auth";
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  DocumentData,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { create } from "zustand";
import { auth, db } from "../firebase/config";

export type CartItem = { productId: string; qty: number };
export type Order = {
  id?: string;
  userId: string;
  items: CartItem[];
  totalCost: number;
  status: string;
  paymentMethod: string;
  createdAt?: any;
  address: string;        
  phoneNumber: string;
};


type Address = {
  address1?: string;
  city?: string;
  state?: string;
  pin?: string;
};

type UserData = {
  id: string;
  email: string;
  username?: string;
  createdAt?: any;
  profilePic?: string;
  cart?: CartItem[];
  wishlist?: string[];
  orders?: string[];
  address?: Address;
  phoneNumber?: string;
};

type UserStore = {
  user: UserData | null;
  loading: boolean;
  initAuthListener: () => void;
  signUp: (email: string, password: string, username?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  loadUserDoc: (uid: string) => Promise<void>;
  addToCart: (productId: string, qty?: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  updateCartQty: (productId: string, qty: number) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  placeOrder: (
  items: CartItem[],
  totalCost: number,
  paymentMethod: string,
  address: string,       
  phoneNumber: string,
  razorpayPaymentId?: string
) => Promise<void>;


  updateContactInfo: (
  addressData: Address,
  phoneNumber?: string
) => Promise<void>;

  updateUserName: (updatedName: string) => Promise<void>;
  deleteUser: () => Promise<void>;
};

export const useUserStore = create<UserStore>((set, get) => ({
  user: null,
  loading: true,
  initAuthListener: () => {
    
    set({ loading: true });

    onAuthStateChanged(auth, async (fbUser) => {
      try {
        if (fbUser) {
          await get().loadUserDoc(fbUser.uid);
        } else {
          // no firebase user -> clear store
          set({ user: null, loading: false });
        }
      } catch (err) {
        console.error("initAuthListener error:", err);
        set({ user: null, loading: false });
      }
    });
  },

  loadUserDoc: async (uid) => {
    const docRef = doc(db, "users", uid);

    try {
      const snap = await getDoc(docRef);

      if (snap.exists()) {
        const data = snap.data() as UserData;
        set({ user: { ...data, id: uid }, loading: false });
        return true;
      } else {
        const firebaseUser = auth.currentUser;
        const userDoc = {
  id: uid,
  email: firebaseUser?.email || "",
  username: "",
  createdAt: serverTimestamp(),
  profilePic: "",
  cart: [],
  wishlist: [],
  orders: [],
  address: {
    address1: "",
    city: "",
    state: "",
    pin: "",
  },
  phoneNumber: "",
};

        await setDoc(docRef, userDoc);
        set({ user: { ...userDoc, createdAt: new Date() } as UserData, loading: false });
        return true;
      }
    } catch (error) {
      console.error("loadUserDoc error:", error);
      set({ user: null, loading: false });
      return false;
    }
  },
  signUp: async (email, password, username) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    const userDoc = {
  id: uid,
  email,
  username: username,
  createdAt: serverTimestamp(),
  profilePic: "",
  cart: [],
  wishlist: [],
  orders: [],
  address: {
    address1: "",
    city: "",
    state: "",
    pin: "",
  },
  phoneNumber: "",
};

    await setDoc(doc(db, "users", uid), userDoc);
    set({ user: { ...userDoc, createdAt: new Date() }, loading: false });
  },

  signIn: async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await get().loadUserDoc(cred.user.uid);
  },

  signOutUser: async () => {
    await signOut(auth);
    set({ user: null });
  },

  addToCart: async (productId, qty = 1) => {
    const user = get().user;
    if (!user) throw new Error("Not signed in");
    const uid = user.id;
    const docRef = doc(db, "users", uid);
    const snap = await getDoc(docRef);
    const data = snap.exists() ? (snap.data() as DocumentData) : {};
    const cart: CartItem[] = (data.cart as CartItem[]) || [];

    const idx = cart.findIndex((c) => c.productId === productId);
    if (idx >= 0) cart[idx].qty += qty;
    else cart.push({ productId, qty });

    await updateDoc(docRef, { cart });
    await get().loadUserDoc(uid);
  },

  removeFromCart: async (productId) => {
    const user = get().user;
    if (!user) throw new Error("Not signed in");
    const uid = user.id;
    const docRef = doc(db, "users", uid);
    const snap = await getDoc(docRef);
    const cart: CartItem[] =
      (snap.exists() ? (snap.data() as DocumentData).cart : []) || [];
    const newCart = cart.filter((c) => c.productId !== productId);
    await updateDoc(docRef, { cart: newCart });
    await get().loadUserDoc(uid);
  },

  updateCartQty: async (productId, qty) => {
    const user = get().user;
    if (!user) throw new Error("Not signed in");
    const uid = user.id;
    const docRef = doc(db, "users", uid);
    const snap = await getDoc(docRef);
    const cart: CartItem[] =
      (snap.exists() ? (snap.data() as DocumentData).cart : []) || [];
    const idx = cart.findIndex((c) => c.productId === productId);
    if (idx >= 0) {
      cart[idx].qty = qty;
      await updateDoc(docRef, { cart });
      await get().loadUserDoc(uid);
    }
  },

  toggleWishlist: async (productId) => {
    const user = get().user;
    if (!user) throw new Error("Not signed in");
    const uid = user.id;
    const docRef = doc(db, "users", uid);
    const wishlist = Array.isArray(user.wishlist) ? user.wishlist : [];
    const isInWishlist = wishlist.includes(productId);

    try {
      await updateDoc(docRef, {
        wishlist: isInWishlist ? arrayRemove(productId) : arrayUnion(productId),
      });

      set({
        user: {
          ...user,
          wishlist: isInWishlist
            ? wishlist.filter((id) => id !== productId)
            : [...wishlist, productId],
        },
      });
    } catch (error) {
      console.error("Error toggling wishlist:", error);
    }
  },

  placeOrder: async (items, totalCost, paymentMethod, address, phoneNumber,razorpayPaymentId) => {
    const user = get().user;
    if (!user) throw new Error("Not signed in");

    const orderData = {
    userId: user.id,
    items,
    totalCost,
    paymentMethod,
    address,
    phoneNumber,
    createdAt: serverTimestamp(),
    status: "Placed",
    razorpayPaymentId: razorpayPaymentId || null, 
  };

    const orderRef = await addDoc(collection(db, "orders"), orderData);
    const userRef = doc(db, "users", user.id);
    await updateDoc(userRef, { orders: arrayUnion(orderRef.id), cart: [] });
    await get().loadUserDoc(user.id);
  },

  updateContactInfo: async (addressData, phone) => {
  const userRef = doc(db, "users", auth.currentUser.uid);

  await updateDoc(userRef, {
    phoneNumber: phone,
    address: {
      address1: addressData?.address1,
      city: addressData?.city,
      state: addressData?.state,
      pin: addressData?.pin,
    },
  });
}
,

  updateUserName: async (updatedName: string) => {
    const user = get().user;
    if (!user) throw new Error("Not signed in");

    const uid = user.id;
    const docRef = doc(db, "users", uid);

    await updateDoc(docRef, { username: updatedName });
    set({ user: { ...user, username: updatedName } });
  },
  deleteUser: async () => {
    const user = get().user;
    const firebaseUser = auth.currentUser;

    if (!user || !firebaseUser) {
      throw new Error("User not signed in.");
    }

    const uid = user.id;
    const userDocRef = doc(db, "users", uid);

    try {
      await deleteDoc(userDocRef);
      console.log(`Firestore document for user ${uid} deleted.`);

      await firebaseDeleteUser(firebaseUser);
      console.log(`Firebase auth user ${uid} deleted.`);

      set({ user: null, loading: false });
    } catch (error) {
      throw error;
    }
  },
}));
