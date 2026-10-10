import {
  completeTodo,
  createTodo,
  deleteTodo,
  getTodos,
  syncTodos,
} from '../../../services/todos';
import { NewTodo, Todo } from '../domain/todo';
import { TodoRepository } from '../domain/todo-repository';
export class TodoRepositoryImpl implements TodoRepository {
  getTasks(ownerUid: string): Promise<{ todos: Todo[]; offline: boolean }> {
    return getTodos(ownerUid);
  }
  createTask(ownerUid: string, task: NewTodo): Promise<Todo> {
    return createTodo(ownerUid, task.note);
  }
  completeTask(
    ownerUid: string,
    id: string,
    isCompleted: boolean,
  ): Promise<void> {
    return completeTodo(ownerUid, id, isCompleted);
  }
  deleteTask(ownerUid: string, id: string): Promise<void> {
    return deleteTodo(ownerUid, id);
  }
  syncTasks(ownerUid: string, todos: Todo[]): Promise<void> {
    return syncTodos(ownerUid, todos);
  }
}
