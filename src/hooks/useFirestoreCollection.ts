import { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  QueryConstraint,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface UseCollectionOptions<T> {
  enabled?: boolean;
  maxItems?: number;
  constraints?: QueryConstraint[];
  fallback?: T[];
}

export function useFirestoreCollection<T extends { id: string }>(
  collectionName: string,
  options: UseCollectionOptions<T> = {}
) {
  const { enabled = true, maxItems = 60, constraints = [], fallback = [] } = options;
  const [data, setData] = useState<T[]>(fallback);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);
  const [fromFirestore, setFromFirestore] = useState<boolean>(false);

  // Serialize constraints key lightly using enabled/maxItems/collectionName
  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const colRef = collection(db, collectionName);
    const q = query(colRef, ...constraints, limit(maxItems));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<T, 'id'>),
        })) as T[];
        if (rows.length > 0) {
          setData(rows);
          setFromFirestore(true);
        } else {
          setData(fallback);
          setFromFirestore(false);
        }
        setError(null);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, collectionName, true);
        setData(fallback);
        setFromFirestore(false);
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionName, enabled, maxItems]);

  return { data, loading, error, fromFirestore, setData };
}
