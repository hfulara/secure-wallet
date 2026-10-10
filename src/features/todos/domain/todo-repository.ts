import { Todo, NewTodo } from './todo';
export interface TodoRepository {
  getTasks(ownerUid: string): Promise<{ todos: Todo[]; offline: boolean }>;
  createTask(ownerUid: string, task: NewTodo): Promise<Todo>;
  completeTask(
    ownerUid: string,
    id: string,
    isCompleted: boolean,
  ): Promise<void>;
  deleteTask(ownerUid: string, id: string): Promise<void>;
  syncTasks(ownerUid: string, todos: Todo[]): Promise<void>;
}
