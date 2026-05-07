import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import api from '../lib/api'

type Collection = { name: string; count: number }
type CollectionsResponse = { collections: Collection[] }

type Props = {
  visible: boolean
  currentCollection: string
  onSelect: (collection: string) => void
  onClose: () => void
}

const COLLECTION_LABELS: Record<string, string> = {
  default: 'Хадгалсан',
}

function collectionLabel(name: string): string {
  return COLLECTION_LABELS[name] ?? name
}

export function CollectionPicker({ visible, currentCollection, onSelect, onClose }: Props) {
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['bookmarks', 'collections'],
    queryFn: async () => {
      const { data: res } = await api.get<CollectionsResponse>('/api/bookmarks/collections')
      return res.collections
    },
    enabled: visible,
  })

  const collections = data ?? []

  function handleAdd() {
    const trimmed = newName.trim()
    if (!trimmed) return
    onSelect(trimmed)
    setNewName('')
    setAdding(false)
  }

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <Pressable onPress={onClose} style={styles.backdrop} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>Collection сонгох</Text>

        {isLoading ? (
          <ActivityIndicator color="#F97316" style={styles.loader} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
            <Pressable
              onPress={() => onSelect('default')}
              style={[styles.row, currentCollection === 'default' && styles.rowActive]}
            >
              <Text style={[styles.rowText, currentCollection === 'default' && styles.rowTextActive]}>
                Хадгалсан
              </Text>
              {currentCollection === 'default' ? (
                <Text style={styles.checkmark}>✓</Text>
              ) : null}
            </Pressable>
            {collections
              .filter((c) => c.name !== 'default')
              .map((col) => (
                <Pressable
                  key={col.name}
                  onPress={() => onSelect(col.name)}
                  style={[styles.row, currentCollection === col.name && styles.rowActive]}
                >
                  <Text
                    style={[styles.rowText, currentCollection === col.name && styles.rowTextActive]}
                  >
                    {collectionLabel(col.name)}
                  </Text>
                  <Text style={styles.countText}>{col.count}</Text>
                  {currentCollection === col.name ? (
                    <Text style={styles.checkmark}>✓</Text>
                  ) : null}
                </Pressable>
              ))}
          </ScrollView>
        )}

        {adding ? (
          <View style={styles.addRow}>
            <TextInput
              autoFocus
              placeholder="Collection нэр"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={handleAdd}
            />
            <Pressable onPress={handleAdd} style={styles.addConfirmBtn}>
              <Text style={styles.addConfirmText}>Нэмэх</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setAdding(true)} style={styles.newBtn}>
            <Text style={styles.newBtnText}>+ Шинэ collection</Text>
          </Pressable>
        )}

        <Pressable onPress={onClose} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Болих</Text>
        </Pressable>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingBottom: 36,
    paddingTop: 12,
    maxHeight: '70%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 12,
  },
  loader: {
    marginVertical: 24,
  },
  list: {
    maxHeight: 300,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  rowActive: {
    backgroundColor: '#FFF7ED',
  },
  rowText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#374151',
  },
  rowTextActive: {
    color: '#F97316',
  },
  countText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  checkmark: {
    fontSize: 16,
    color: '#F97316',
    fontWeight: '900',
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#F9FAFB',
  },
  addConfirmBtn: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F97316',
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addConfirmText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  newBtn: {
    marginTop: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#6B7280',
  },
  cancelBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#374151',
  },
})
