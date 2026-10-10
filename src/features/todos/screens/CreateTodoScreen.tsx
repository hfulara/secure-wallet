import React, { useState } from 'react';
import { Alert, Modal, TextInput, View } from 'react-native';
import { Button } from '../../../core/components/Button';
import { Header } from '../../../core/components/Header';
import { styles } from '../../../core/components/styles';
import { isValidTask } from '../../../core/utils/validation';
import { SafeAreaView } from 'react-native-safe-area-context';
export function CreateTodoScreen({
  visible,
  saving,
  onClose,
  onCreate,
}: {
  visible: boolean;
  saving: boolean;
  onClose: () => void;
  onCreate: (note: string) => Promise<void>;
}) {
  const [note, setNote] = useState('');
  const submit = async () => {
    if (!isValidTask(note)) return Alert.alert('Task cannot be empty');
    await onCreate(note.trim());
    setNote('');
    onClose();
  };
  return (
    <Modal visible={visible} animationType='slide' onRequestClose={onClose}>
      <SafeAreaView style={styles.flex}>
        <Header title='Create Task' onMenu={onClose} />
        <View style={{ margin: 18 }}>
          <TextInput
            autoFocus
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={500}
            placeholder='Task details'
            placeholderTextColor='#71858a'
            style={[styles.input, styles.taskInput]}
          />
          <Button
            title={saving ? 'Creating...' : 'Create'}
            onPress={() => void submit()}
            disabled={saving}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
