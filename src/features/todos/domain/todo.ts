export type Todo = {
  id: string;
  note: string;
  isCompleted: boolean;
  dateTime: string;
};
export type NewTodo = Pick<Todo, 'note'>;
