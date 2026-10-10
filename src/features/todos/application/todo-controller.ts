import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../../../core/errors/app-error';
import { NewTodo, Todo } from '../domain/todo';
import { TodoRepository } from '../domain/todo-repository';
export function useTodoController(
  repository: TodoRepository,
  ownerUid: string,
) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(
    async (refresh = false) => {
      refresh ? setRefreshing(true) : setLoading(true);
      setError('');
      try {
        const result = await repository.getTasks(ownerUid);
        setTodos([...result.todos].reverse());
      } catch (reason) {
        setError(errorMessage(reason, 'Unable to load tasks.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [ownerUid, repository],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const add = async (task: NewTodo) => {
    await repository.createTask(ownerUid, task);
    await load();
  };
  const complete = async (todo: Todo) => {
    const isCompleted = !todo.isCompleted;
    await repository.completeTask(ownerUid, todo.id, isCompleted);
    setTodos((current) =>
      current.map((item) =>
        item.id === todo.id ? { ...item, isCompleted } : item,
      ),
    );
  };
  const remove = async (id: string) => {
    await repository.deleteTask(ownerUid, id);
    setTodos((current) => current.filter((todo) => todo.id !== id));
  };
  const sync = async (ownerUid: string) => {
    await repository.syncTasks(ownerUid, todos);
  };
  return {
    todos,
    loading,
    refreshing,
    error,
    reload: load,
    add,
    complete,
    remove,
    sync,
  };
}
