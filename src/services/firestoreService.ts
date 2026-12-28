import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_PRODUCTS } from '../data/seedProducts';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_EMAIL,
  AffiliateProduct,
  ProductCategory,
  StorePlatform,
  StudioArtworkKey,
} from '../types/product';
import { isSafeHttpUrl } from '../utils/storage';

const PRODUCTS_COL = 'products';
const ADMINS_COL = 'admins';
const META_COL = 'meta';
const SEED_DOC_ID = 'seed';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function mapDocToProduct(id: string, data: Record<string, unknown>): AffiliateProduct {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    store: (data.store as StorePlatform) || 'Amazon',
    category: (data.category as ProductCategory) || 'ইলেকট্রনিক্স',
    price: typeof data.price === 'number' ? data.price : 0,
    originalPrice:
      typeof data.originalPrice === 'number' && data.originalPrice > 0
        ? data.originalPrice
        : undefined,
    rating: typeof data.rating === 'number' ? data.rating : 4.5,
    reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
    imageUrl:
      typeof data.imageUrl === 'string' && isSafeHttpUrl(data.imageUrl)
        ? data.imageUrl
        : undefined,
    artworkKey: (data.artworkKey as StudioArtworkKey) || undefined,
    affiliateUrl:
      typeof data.affiliateUrl === 'string' && isSafeHttpUrl(data.affiliateUrl)
        ? data.affiliateUrl
        : 'https://www.amazon.com',
    description: typeof data.description === 'string' ? data.description : '',
    highlights: Array.isArray(data.highlights)
      ? data.highlights.filter((h): h is string => typeof h === 'string').slice(0, 10)
      : [],
    featured: Boolean(data.featured),
    isActive: data.isActive !== false,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    clicks: typeof data.clicks === 'number' ? data.clicks : 0,
    createdAt: toIsoString(data.createdAt),
  };
}

export function sanitizeProductPayload(
  input: Omit<AffiliateProduct, 'id' | 'createdAt' | 'clicks' | 'ownerUid'> & {
    clicks?: number;
  },
) {
  const title = input.title.trim().slice(0, 140);
  const description = input.description.trim().slice(0, 1200);
  const affiliateUrl = input.affiliateUrl.trim().slice(0, 600);
  const price = Math.max(0, Math.min(1000000, Number(input.price) || 0));
  const rating = Math.max(0, Math.min(5, Number(input.rating) || 0));
  const reviewCount = Math.max(
    0,
    Math.min(10000000, Math.round(Number(input.reviewCount) || 0)),
  );
  const highlights = input.highlights
    .map((h) => h.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 10);
  const clicks = Math.max(0, Math.min(100000000, Math.round(Number(input.clicks) || 0)));

  const payload: Record<string, unknown> = {
    title,
    store: input.store,
    category: input.category,
    price,
    rating,
    reviewCount,
    affiliateUrl,
    description,
    highlights,
    featured: Boolean(input.featured),
    isActive: input.isActive !== false,
    clicks,
  };

  if (
    typeof input.originalPrice === 'number' &&
    Number.isFinite(input.originalPrice) &&
    input.originalPrice > 0
  ) {
    payload.originalPrice = Math.min(1000000, input.originalPrice);
  }

  const trimmedImage = input.imageUrl?.trim();
  if (trimmedImage && isSafeHttpUrl(trimmedImage)) {
    payload.imageUrl = trimmedImage.slice(0, 500);
  }

  if (input.artworkKey) {
    payload.artworkKey = input.artworkKey;
  }

  return payload;
}

export async function fetchActiveProducts(): Promise<AffiliateProduct[]> {
  try {
    const q = query(
      collection(db, PRODUCTS_COL),
      where('isActive', '==', true),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToProduct(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_COL);
  }
}

export async function fetchAllProductsAdmin(): Promise<AffiliateProduct[]> {
  try {
    const q = query(collection(db, PRODUCTS_COL), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToProduct(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_COL);
  }
}

export function generateSafeDocId(prefix = 'gp'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function createProductDoc(
  input: Omit<AffiliateProduct, 'id' | 'createdAt' | 'clicks' | 'ownerUid'>,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('অ্যাডমিন লগইন ছাড়া পণ্য যোগ করা যাবে না।');
  }
  const id = generateSafeDocId('gp');
  const docPath = `${PRODUCTS_COL}/${id}`;
  try {
    const base = sanitizeProductPayload({ ...input, clicks: 0 });
    await setDoc(doc(db, PRODUCTS_COL, id), {
      ...base,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateProductDoc(
  productId: string,
  input: Omit<AffiliateProduct, 'id' | 'createdAt' | 'ownerUid'>,
): Promise<void> {
  const docPath = `${PRODUCTS_COL}/${productId}`;
  try {
    const base = sanitizeProductPayload(input);
    await updateDoc(doc(db, PRODUCTS_COL, productId), {
      ...base,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteProductDoc(productId: string): Promise<void> {
  const docPath = `${PRODUCTS_COL}/${productId}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_COL, productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function checkIsSeeded(): Promise<boolean> {
  const path = `${META_COL}/${SEED_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, META_COL, SEED_DOC_ID));
    return snap.exists() && snap.data()?.seeded === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedInitialProductsOnce(): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('নমুনা পণ্য লোড করতে অ্যাডমিন লগইন প্রয়োজন।');
  }
  const seedRef = doc(db, META_COL, SEED_DOC_ID);
  try {
    const existingSeed = await getDoc(seedRef);
    if (existingSeed.exists() && existingSeed.data()?.seeded === true) {
      return 0;
    }

    const batch = writeBatch(db);
    for (const item of SEED_PRODUCTS) {
      const ref = doc(db, PRODUCTS_COL, item.id);
      const base = sanitizeProductPayload({
        title: item.title,
        store: item.store,
        category: item.category,
        price: item.price,
        originalPrice: item.originalPrice,
        rating: item.rating,
        reviewCount: item.reviewCount,
        imageUrl: item.imageUrl,
        artworkKey: item.artworkKey,
        affiliateUrl: item.affiliateUrl,
        description: item.description,
        highlights: item.highlights,
        featured: item.featured,
        isActive: true,
        clicks: item.clicks,
      });
      batch.set(ref, {
        ...base,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(seedRef, {
      seeded: true,
      count: SEED_PRODUCTS.length,
      seededBy: uid,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return SEED_PRODUCTS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${PRODUCTS_COL}/batch-seed`);
  }
}

export async function syncBootstrappedAdminRecord(): Promise<void> {
  const user = auth.currentUser;
  if (
    !user ||
    !user.emailVerified ||
    user.email?.toLowerCase() !== ADMIN_EMAIL
  ) {
    return;
  }
  const adminRef = doc(db, ADMINS_COL, user.uid);
  try {
    const snap = await getDoc(adminRef);
    if (!snap.exists()) {
      await setDoc(adminRef, {
        email: ADMIN_EMAIL,
        role: 'admin',
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ADMINS_COL}/${user.uid}`);
  }
}
