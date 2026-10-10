import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { collection, getFirestore, setDoc, doc } from 'firebase/firestore';
import { firebaseConfig } from '../config';

export type Todo = {
  id: string;
  note: string;
  isCompleted: boolean;
  dateTime: string;
};

const cacheKey = (ownerUid: string) => `secure-wallet/tasks/${ownerUid}`;
const TODOS_COLLECTION = 'Todos';
const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

export async function getTodos(
  ownerUid: string,
): Promise<{ todos: Todo[]; offline: boolean }> {
  const cached = await AsyncStorage.getItem(cacheKey(ownerUid));
  return {
    todos: cached ? (JSON.parse(cached) as Todo[]) : [],
    offline: true,
  };
}

export async function createTodo(
  ownerUid: string,
  note: string,
): Promise<Todo> {
  const todo: Todo = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    note: note.trim(),
    isCompleted: false,
    dateTime: new Date().toISOString(),
  };
  const cached = await AsyncStorage.getItem(cacheKey(ownerUid));
  await AsyncStorage.setItem(
    cacheKey(ownerUid),
    JSON.stringify([...(cached ? (JSON.parse(cached) as Todo[]) : []), todo]),
  );
  return todo;
}

export async function completeTodo(
  ownerUid: string,
  id: string,
  isCompleted: boolean,
): Promise<void> {
  const cached = await AsyncStorage.getItem(cacheKey(ownerUid));
  const todos = cached ? (JSON.parse(cached) as Todo[]) : [];
  const updatedTodos = todos.map((todo) =>
    todo.id === id ? { ...todo, isCompleted } : todo,
  );

  await AsyncStorage.setItem(cacheKey(ownerUid), JSON.stringify(updatedTodos));
}

export async function deleteTodo(ownerUid: string, id: string): Promise<void> {
  const cached = await AsyncStorage.getItem(cacheKey(ownerUid));
  const todos = cached ? (JSON.parse(cached) as Todo[]) : [];
  const remainingTodos = todos.filter((todo) => todo.id !== id);

  await AsyncStorage.setItem(
    cacheKey(ownerUid),
    JSON.stringify(remainingTodos),
  );
}

export async function syncTodos(
  ownerUid: string,
  todos: Todo[],
): Promise<void> {
  await Promise.all(
    todos.map((todo) =>
      setDoc(doc(collection(db, TODOS_COLLECTION), `${ownerUid}_${todo.id}`), {
        OwnerUID: ownerUid,
        LocalID: todo.id,
        Note: todo.note,
        IsCompleted: todo.isCompleted,
        DateTime: todo.dateTime,
        SyncedAt: new Date().toISOString(),
      }),
    ),
  );
}
