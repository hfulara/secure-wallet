import React, { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Header } from '../../../core/components/Header';
import { styles } from '../../../core/components/styles';
import {
  ACCOUNT_CREATION_LIMIT,
  unlimitedAccountOwnerUids,
} from '../../../config';
import { formatDateTime } from '../../../core/utils/date-time';
import { isValidTask } from '../../../core/utils/validation';
import { TodoRepository } from '../domain/todo-repository';
import { CreateTodoScreen } from './CreateTodoScreen';
import { useTodoController } from '../application/todo-controller';
export function TodoTasksScreen({
  repository,
  onMenu,
  ownerUid,
}: {
  repository: TodoRepository;
  onMenu: () => void;
  ownerUid: string;
}) {
  const [createVisible, setCreateVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const controller = useTodoController(repository, ownerUid);
  const hasUnlimitedTodoCreation = unlimitedAccountOwnerUids.includes(ownerUid);
  const canCreateTodo =
    hasUnlimitedTodoCreation ||
    controller.todos.length < ACCOUNT_CREATION_LIMIT;
  const todoLimitMessage =
    'We are working hard to release subscription based account creation. Meanwhile, enjoy five tasks to be saved.';

  const add = async (note: string) => {
    if (!isValidTask(note)) return;
    if (!canCreateTodo) {
      Alert.alert('Task limit reached', todoLimitMessage);
      return;
    }
    setSaving(true);
    try {
      await controller.add({ note });
    } catch (error) {
      Alert.alert(
        'Unable to create task',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    if (!canCreateTodo) {
      Alert.alert('Task limit reached', todoLimitMessage);
      return;
    }
    setCreateVisible(true);
  };

  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await controller.sync(ownerUid);
      Alert.alert('Sync complete', 'Your local tasks were saved to Firestore.');
    } catch (error) {
      Alert.alert(
        'Unable to sync tasks',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setSyncing(false);
    }
  };

  const confirmDelete = (id: string, note: string) => {
    Alert.alert('Delete task?', `This will permanently delete this task.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void controller.remove(id).catch((error) => {
            Alert.alert(
              'Unable to delete task',
              error instanceof Error ? error.message : 'Please try again.',
            );
          });
        },
      },
    ]);
  };

  return (
    <View style={styles.flex}>
      <Header
        title='All Tasks'
        onMenu={onMenu}
        rightAction={() => void sync()}
        rightActionLabel={syncing ? 'Syncing tasks' : 'Sync tasks to Firestore'}
      />
      {controller.loading ? (
        <View style={styles.center}>
          <ActivityIndicator color='#38707f' />
          <Text style={styles.muted}>Loading...</Text>
        </View>
      ) : controller.error ? (
        <View style={styles.center}>
          <Text style={styles.empty}>{controller.error}</Text>
          <Pressable onPress={() => void controller.reload()}>
            <Text style={{ color: '#38707f', marginTop: 12 }}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={controller.todos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            controller.todos.length ? styles.list : styles.emptyList
          }
          refreshing={controller.refreshing}
          onRefresh={() => void controller.reload(true)}
          ListEmptyComponent={<Text style={styles.empty}>No tasks exist</Text>}
          renderItem={({ item }) => (
            <View style={styles.task}>
              <Pressable
                accessibilityRole='checkbox'
                accessibilityLabel={`Mark ${item.note} as ${
                  item.isCompleted ? 'incomplete' : 'complete'
                }`}
                accessibilityState={{ checked: item.isCompleted }}
                style={[styles.check, item.isCompleted && styles.checked]}
                onPress={() => void controller.complete(item)}
              >
                <Text style={styles.checkMark}>
                  {item.isCompleted ? '✓' : ''}
                </Text>
              </Pressable>
              <View style={styles.taskCopy}>
                <Text
                  style={[
                    styles.taskNote,
                    item.isCompleted && styles.completedTaskNote,
                  ]}
                >
                  {item.note}
                </Text>
                <Text style={styles.taskDate}>
                  {formatDateTime(item.dateTime)}
                </Text>
              </View>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel={`Delete ${item.note}`}
                style={styles.accountAction}
                onPress={() => confirmDelete(item.id, item.note)}
              >
                <Feather name='trash-2' size={22} color='#b42318' />
              </Pressable>
            </View>
          )}
        />
      )}
      <Pressable
        accessibilityLabel='Add task'
        style={styles.fab}
        onPress={openCreate}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
      <CreateTodoScreen
        visible={createVisible}
        saving={saving}
        onClose={() => setCreateVisible(false)}
        onCreate={add}
      />
    </View>
  );
}
