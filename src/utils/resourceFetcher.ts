import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  PACK_BASICO_RESOURCE_TITLES,
  PACK_EDUCATIVO_OWN_RESOURCE_TITLES,
  PACK_INTEGRAL_OWN_RESOURCE_TITLES,
} from '../config';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { PackTier, RecursoDoc, ResourcePackTier } from '../types/app';

export async function fetchAllowedResources(
  pack: PackTier,
  individualTitles: string[]
): Promise<RecursoDoc[]> {
  const allowedPacks: ResourcePackTier[] = [];
  if (pack === 'basico') {
    allowedPacks.push('basico');
  } else if (pack === 'educativo') {
    allowedPacks.push('basico', 'educativo');
  } else if (pack === 'integral') {
    allowedPacks.push('basico', 'educativo', 'integral');
  }

  const byId = new Map<string, RecursoDoc>();

  for (const p of allowedPacks) {
    try {
      const q = query(
        collection(db, 'recursos'),
        where('pack', '==', p),
        limit(120)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        byId.set(docSnap.id, {
          id: docSnap.id,
          ...(docSnap.data() as Omit<RecursoDoc, 'id'>),
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'recursos');
    }
  }

  const uniqueTitles = Array.from(
    new Set(individualTitles.map((t) => t.trim()).filter(Boolean))
  );

  for (const title of uniqueTitles) {
    try {
      const q = query(
        collection(db, 'recursos'),
        where('titulo', '==', title),
        where('recursoIndividual', '==', true),
        limit(5)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        byId.set(docSnap.id, {
          id: docSnap.id,
          ...(docSnap.data() as Omit<RecursoDoc, 'id'>),
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'recursos');
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.titulo.localeCompare(b.titulo, 'es')
  );
}

export function filterMemberResources(
  allFetched: RecursoDoc[],
  pack: PackTier,
  individualTitles: string[]
): { visible: RecursoDoc[]; pendingTitles: string[] } {
  const indivSet = new Set(individualTitles.map((t) => t.toLowerCase()));

  const visible = allFetched.filter((res) => {
    const titleLower = res.titulo.toLowerCase();
    if (res.recursoIndividual !== false && indivSet.has(titleLower)) {
      return true;
    }

    if (pack === 'basico') {
      return res.pack === 'basico';
    }
    if (pack === 'educativo') {
      return res.pack === 'basico' || res.pack === 'educativo';
    }
    if (pack === 'integral') {
      return (
        res.pack === 'basico' ||
        res.pack === 'educativo' ||
        res.pack === 'integral'
      );
    }
    return false;
  });

  const visibleTitleSet = new Set(visible.map((v) => v.titulo.toLowerCase()));
  const expectedTitles: string[] = [];

  if (pack === 'basico' || pack === 'educativo' || pack === 'integral') {
    expectedTitles.push(...PACK_BASICO_RESOURCE_TITLES);
  }
  if (pack === 'educativo' || pack === 'integral') {
    expectedTitles.push(...PACK_EDUCATIVO_OWN_RESOURCE_TITLES);
  }
  if (pack === 'integral') {
    expectedTitles.push(...PACK_INTEGRAL_OWN_RESOURCE_TITLES);
  }
  expectedTitles.push(...individualTitles);

  const uniqueExpected = Array.from(new Set(expectedTitles));
  const pendingTitles = uniqueExpected.filter(
    (title) => !visibleTitleSet.has(title.toLowerCase())
  );

  return { visible, pendingTitles };
}
