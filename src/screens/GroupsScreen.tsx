import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, RefreshControl, TextInput, StyleSheet, I18nManager } from 'react-native';
import { getAllGroups, deleteGroup } from '../database/groups';
import { getStudentsByGroup } from '../database/students';
import { calculateStudentBalance } from '../database/payments';
import { Group } from '../types';
import { formatCurrency } from '../utils/numberConverter';


interface Props {
  navigation: any;
}

interface GroupWithBalance extends Group {
  totalBalance: number;
  studentCount: number;
}

export default function GroupsScreen({ navigation }: Props) {
  const [groups, setGroups] = useState<GroupWithBalance[]>([]);
  const [filteredGroups, setFilteredGroups] = useState<GroupWithBalance[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      const groupsData = await getAllGroups();
      const groupsWithBalances: GroupWithBalance[] = [];

      for (const group of groupsData) {
        const students = await getStudentsByGroup(group.id);
        let totalBalance = 0;

        for (const student of students) {
          const balance = await calculateStudentBalance(student.id);
          totalBalance += balance;
        }

        groupsWithBalances.push({
          ...group,
          totalBalance,
          studentCount: students.length,
        });
      }

      setGroups(groupsWithBalances);
      applySearch(groupsWithBalances, searchQuery);
    } catch (error) {
      console.error('Error loading groups:', error);
    }
  };

  const applySearch = (data: GroupWithBalance[], query: string) => {
    if (!query.trim()) {
      setFilteredGroups(data);
      return;
    }
    
    const filtered = data.filter(group => 
      group.name.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredGroups(filtered);
  };

  useEffect(() => {
    applySearch(groups, searchQuery);
  }, [searchQuery]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleDeleteGroup = (groupId: number, groupName: string) => {
    Alert.alert(
      'تأكيد الحذف',
      `هل تريد حذف مجموعة "${groupName}"؟\nسيتم نقل الطلاب إلى قائمة الطلاب الفرديين.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteGroup(groupId);
              await loadData();
              Alert.alert('نجح', 'تم حذف المجموعة بنجاح');
            } catch (error) {
              Alert.alert('خطأ', 'فشل في حذف المجموعة');
            }
          }
        }
      ]
    );
  };

  const renderGroup = ({ item }: { item: GroupWithBalance }) => (
    <View style={styles.groupCard}>
      <TouchableOpacity
        style={styles.groupMainContent}
        onPress={() => navigation.navigate('GroupDetails', { groupId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.groupInfo}>
          <Text style={styles.groupName}>{item.name}</Text>
          <View style={styles.groupStats}>
            <Text style={styles.statText}>👥 {item.studentCount} طالب/ـة</Text>
            {item.phone && <Text style={styles.statText}>📱 {item.phone}</Text>}
          </View>
          <View style={styles.balanceContainer}>
            <Text style={[styles.balanceAmount, item.totalBalance > 0 ? styles.balancePositive : styles.balanceZero]}>
              {formatCurrency(item.totalBalance)}
            </Text>
            <Text style={styles.balanceLabel}>إجمالي المستحقات</Text>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.groupActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate('EditGroup', { groupId: item.id })}
          activeOpacity={0.7}
        >
          <Text style={styles.editButtonText}>✏️ تعديل</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteGroup(item.id, item.name)}
          activeOpacity={0.7}
        >
          <Text style={styles.deleteButtonText}>🗑️ حذف</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📚 المجموعات</Text>
        <Text style={styles.headerSubtitle}>المدرس: عبد الله الكلكول</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 ابحث عن مجموعة..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9ca3af"
        />
      </View>

      <FlatList
        data={filteredGroups}
        renderItem={renderGroup}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6366f1']} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📚</Text>
            <Text style={styles.emptyText}>لا توجد مجموعات حالياً</Text>
            <Text style={styles.emptySubtext}>اضغط على زر + لإضافة مجموعة جديدة</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => navigation.navigate('AddGroup')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => navigation.navigate('AddGroup')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  header: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 28,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#e0e7ff',
    fontSize: 18,
    textAlign: 'center',
    fontWeight: '600',
  },
  searchContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 17,
    textAlign: 'right',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  groupCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    overflow: 'hidden',
    borderRightWidth: 5,
    borderRightColor: '#6366f1',
  },
  groupMainContent: {
    padding: 22,
  },
  groupInfo: {
    alignItems: 'flex-end',
  },
  groupName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'right',
  },
  groupStats: {
    width: '100%',
    marginBottom: 16,
  },
  statText: {
    fontSize: 17,
    color: '#64748b',
    marginBottom: 6,
    textAlign: 'right',
  },
  balanceContainer: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  balancePositive: {
    color: '#dc2626',
  },
  balanceZero: {
    color: '#16a34a',
  },
  balanceLabel: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '600',
  },
  groupActions: {
    flexDirection: 'row-reverse',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  editButton: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#8b5cf6',
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  deleteButton: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#ef4444',
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyIcon: {
    fontSize: 72,
    marginBottom: 20,
  },
  emptyText: {
    color: '#475569',
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 10,
  },
  emptySubtext: {
    color: '#94a3b8',
    fontSize: 17,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  fabButton: {
    position: 'absolute',
    bottom: 28,
    left: 28,
    backgroundColor: '#6366f1',
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 40,
    fontWeight: 'bold',
    marginTop: -4,
  },
});
