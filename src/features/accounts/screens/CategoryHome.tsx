import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../../config';
import { styles as componentStyles } from '../../../core/components/styles';
import { Account } from '../domain/account';
import { normalizeAccountCategory } from '../domain/account';

const categoryIcons: Record<
  string,
  React.ComponentProps<typeof MaterialCommunityIcons>['name']
> = {
  banking: 'bank',
  email: 'email-outline',  
  government: 'card-account-details-outline',
  cards: 'credit-card-outline',
  work: 'briefcase-outline',
  investment: 'chart-line',
  entertainment: 'movie-open-outline',
  social: 'account-group-outline',
  shopping: 'shopping-outline',
  cloud: 'cloud-outline',
  internet: 'web',
  travel: 'airplane',  
  insurance: 'shield-check-outline',
  developer: 'code-braces',
  license: 'certificate-outline', 
  personal: 'folder-lock-outline',
};

export function CategoryHome({
  categories,
  visibleCategories,
  initialSelectionRequired,
  accounts,
  onSelect,
  onCreate,
  onSaveVisibleCategories,
}: {
  categories: string[];
  visibleCategories: string[];
  initialSelectionRequired: boolean;
  accounts: Account[];
  onSelect: (category: string) => void;
  onCreate: (name: string) => Promise<boolean>;
  onSaveVisibleCategories: (categories: string[]) => Promise<void>;
}) {
  const { width } = useWindowDimensions();
  const [categoryActionsVisible, setCategoryActionsVisible] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);
  const [manageVisible, setManageVisible] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [savingCategories, setSavingCategories] = useState(false);
  const [name, setName] = useState('');
  const columns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const horizontalPadding = 36;
  const gap = 12;
  const cardWidth = (width - horizontalPadding - gap * (columns - 1)) / columns;

  useEffect(() => {
    if (initialSelectionRequired) {
      setSelectedCategories([]);
      setManageVisible(true);
    }
  }, [initialSelectionRequired]);

  const createCategory = async () => {
    const categoryName = name.trim();
    if (!categoryName) {
      Alert.alert('Category name required', 'Enter a name for this category.');
      return;
    }

    const created = await onCreate(categoryName);
    if (!created) return;
    setName('');
    setCreateVisible(false);
  };

  const openCategoryManager = () => {
    setSelectedCategories([...visibleCategories]);
    setManageVisible(true);
  };

  const openManageCategories = () => {
    setCategoryActionsVisible(false);
    openCategoryManager();
  };

  const openCreateCategory = () => {
    setCategoryActionsVisible(false);
    setCreateVisible(true);
  };

  const toggleCategory = (category: string) => {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((selected) => selected !== category)
        : [...current, category],
    );
  };

  const saveCategorySelection = async () => {
    if (initialSelectionRequired && selectedCategories.length === 0) {
      Alert.alert(
        'Select a category',
        'Choose at least one category to display on your home screen.',
      );
      return;
    }

    setSavingCategories(true);
    try {
      await onSaveVisibleCategories(selectedCategories);
      setManageVisible(false);
    } catch (error) {
      Alert.alert(
        'Unable to save categories',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setSavingCategories(false);
    }
  };

  const displayedCategories = categories.filter((category) =>
    visibleCategories.includes(category),
  );

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 110 }}>
        <View style={{ marginBottom: 18 }}>
          <Text style={{ color: colors.muted, fontSize: 16, marginTop: 5 }}>
            Choose a category to view your saved accounts.
          </Text>
        </View>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'flex-start',
            gap,
          }}
        >
          {displayedCategories.map((category) => {
            const count = accounts.filter(
              (account) =>
                normalizeAccountCategory(account.category) === category,
            ).length;
            const icon =
              categoryIcons[category.toLowerCase()] ?? 'folder-outline';

            return (
              <Pressable
                key={category}
                accessibilityRole='button'
                accessibilityLabel={`${category}, ${count} accounts`}
                onPress={() => onSelect(category)}
                style={{
                  width: cardWidth,
                  minHeight: 88,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  elevation: 2,
                  shadowColor: '#18343b',
                  shadowOpacity: 0.06,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 3 },
                }}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    flexShrink: 0,
                    backgroundColor: '#e8f1f2',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialCommunityIcons
                    name={icon}
                    size={30}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: colors.ink,
                      fontSize: 14,
                      fontWeight: '700',
                    }}
                  >
                    {category}
                  </Text>
                  <Text
                    style={{
                      color: colors.muted,
                      fontSize: 12,
                      marginTop: 3,
                    }}
                  >
                    {count} {count === 1 ? 'account' : 'accounts'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        {!displayedCategories.length && (
          <Text
            style={{
              color: colors.muted,
              fontSize: 15,
              textAlign: 'center',
              marginVertical: 20,
            }}
          >
            No categories selected. Manage categories to choose what appears
            here.
          </Text>
        )}
      </ScrollView>

      {categoryActionsVisible && (
        <View
          style={{
            position: 'absolute',
            right: 20,
            bottom: 90,
            alignItems: 'flex-end',
            gap: 10,
          }}
        >
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Manage categories'
            onPress={openManageCategories}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              paddingVertical: 13,
              paddingHorizontal: 15,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              elevation: 4,
            }}
          >
            <MaterialCommunityIcons
              name='format-list-checks'
              size={22}
              color={colors.primary}
            />
            <Text style={{ color: colors.primary, fontWeight: '700' }}>
              Manage categories
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Create a category'
            onPress={openCreateCategory}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              paddingVertical: 15,
              paddingHorizontal: 15,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.primary,
              backgroundColor: '#edf5f5',
              elevation: 4,
            }}
          >
            <MaterialCommunityIcons
              name='plus-circle-outline'
              size={22}
              color={colors.primary}
            />
            <Text style={{ color: colors.primary, fontWeight: '700' }}>
              Create a category
            </Text>
          </Pressable>
        </View>
      )}
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={
          categoryActionsVisible ? 'Close category actions' : 'Category settings'
        }
        accessibilityState={{ expanded: categoryActionsVisible }}
        onPress={() => setCategoryActionsVisible((visible) => !visible)}
        style={componentStyles.fab}
      >
        <MaterialCommunityIcons
          name='cog'
          size={27}
          color='#fff'
        />
      </Pressable>

      <Modal
        visible={manageVisible}
        animationType='slide'
        onRequestClose={() => {
          if (!initialSelectionRequired) setManageVisible(false);
        }}
      >
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <SafeAreaView
            edges={['top']}
            style={{ backgroundColor: colors.primary }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 18,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                backgroundColor: colors.primary,
              }}
            >
              <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>
                Manage categories
              </Text>
              {!initialSelectionRequired && (
                <Pressable
                  accessibilityRole='button'
                  accessibilityLabel='Cancel category selection'
                  disabled={savingCategories}
                  onPress={() => setManageVisible(false)}
                  style={{ padding: 8 }}
                >
                  <Text style={{ color: '#fff', fontWeight: '700' }}>
                    Cancel
                  </Text>
                </Pressable>
              )}
            </View>
          </SafeAreaView>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 28 }}>
            <Text style={{ color: colors.muted, marginBottom: 14 }}>
              Select the categories to show on your home screen.
            </Text>
            {categories.map((category) => {
              const checked = selectedCategories.includes(category);
              return (
                <Pressable
                  key={category}
                  accessibilityRole='checkbox'
                  accessibilityState={{ checked }}
                  onPress={() => toggleCategory(category)}
                  style={{
                    minHeight: 54,
                    paddingHorizontal: 14,
                    marginBottom: 9,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: checked ? colors.primary : colors.border,
                    backgroundColor: colors.surface,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <MaterialCommunityIcons
                    name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'}
                    size={24}
                    color={checked ? colors.primary : colors.muted}
                  />
                  <Text
                    style={{
                      color: colors.ink,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {category}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable
            accessibilityRole='button'
            disabled={savingCategories}
            onPress={() => void saveCategorySelection()}
            style={{
              margin: 18,
              marginTop: 0,
              padding: 15,
              borderRadius: 12,
              alignItems: 'center',
              backgroundColor: savingCategories ? colors.muted : colors.primary,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
              {savingCategories ? 'Saving...' : 'Save categories'}
            </Text>
          </Pressable>
        </View>
      </Modal>

      <Modal
        visible={createVisible}
        transparent
        animationType='fade'
        onRequestClose={() => setCreateVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: 24,
            backgroundColor: 'rgba(12, 32, 38, 0.4)',
          }}
        >
          <View
            style={{
              padding: 22,
              borderRadius: 18,
              backgroundColor: colors.surface,
            }}
          >
            <Text
              style={{
                color: colors.primary,
                fontSize: 20,
                fontWeight: '800',
                marginBottom: 8,
              }}
            >
              New category
            </Text>
            <Text style={{ color: colors.muted, marginBottom: 16 }}>
              Keep related accounts organized together.
            </Text>
            <TextInput
              autoFocus
              value={name}
              onChangeText={setName}
              placeholder='Category name'
              placeholderTextColor={colors.muted}
              maxLength={40}
              returnKeyType='done'
              onSubmitEditing={() => void createCategory()}
              style={{
                borderWidth: 1.5,
                borderColor: colors.border,
                borderRadius: 10,
                padding: 14,
                color: colors.ink,
                fontSize: 16,
              }}
            />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 18,
              }}
            >
              <Pressable
                onPress={() => setCreateVisible(false)}
                style={{ padding: 12 }}
              >
                <Text style={{ color: colors.muted, fontWeight: '700' }}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void createCategory()}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 18,
                  borderRadius: 10,
                  backgroundColor: colors.primary,
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>Create</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
