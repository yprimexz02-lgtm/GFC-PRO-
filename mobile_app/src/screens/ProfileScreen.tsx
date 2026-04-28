import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Modal, Alert, TextInput } from 'react-native';
import { Settings, User, Crown, MapPin, Award, Zap, Shield, Check, Clock, LogOut, Edit2, X } from 'lucide-react-native';

const AVATARS = [
    { id: 'default', src: null, label: 'Padrão' },
    { id: 'flamengo', src: require('../../assets/adaptive-icon.png'), label: 'Torcedor' }, // Placeholder assets
    { id: 'ronaldinho', src: require('../../assets/icon.png'), label: 'Bruxo' },
    { id: 'uber_raiz', src: require('../../assets/favicon.png'), label: 'Raiz' },
];

export const ProfileScreen = () => {
    // Mock user data since Clerk is Web-only usually or requires separate setup. 
    // We will use local state to simulate the experience as requested.
    const [user, setUser] = useState({
        name: 'Motorista',
        email: 'motorista@exemplo.com',
        isPro: false,
        avatarId: 'default',
        xp: 350,
        nextLevelXp: 1000,
        level: 1
    });

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const handleUpgrade = () => {
        Alert.alert(
            "Assinatura PRO",
            "Deseja assinar o plano GFC PRO por R$ 12,99/mês?",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Assinar Agora",
                    onPress: () => setUser(prev => ({ ...prev, isPro: true }))
                }
            ]
        );
    };

    const handleUpdateProfile = (newName: string, newAvatar: string) => {
        setUser(prev => ({ ...prev, name: newName, avatarId: newAvatar }));
        setIsEditModalOpen(false);
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.topRow}>
                    <Text style={styles.headerTitle}>Meu Perfil</Text>
                    <TouchableOpacity style={styles.iconBtn}>
                        <Settings size={20} color="#94A3B8" />
                    </TouchableOpacity>
                </View>

                {/* Profile Info */}
                <View style={styles.profileRow}>
                    <TouchableOpacity onPress={() => setIsEditModalOpen(true)} style={styles.avatarContainer}>
                        <View style={styles.avatarWrapper}>
                            <User size={40} color="#64748B" />
                            {/* Real implementation would use Image if src exists */}
                        </View>
                        <View style={styles.editBadge}>
                            <Edit2 size={10} color="#fff" />
                        </View>
                    </TouchableOpacity>

                    <View style={styles.infoCol}>
                        <View style={styles.nameRow}>
                            <Text style={styles.userName}>{user.name}</Text>
                        </View>
                        <View style={styles.tagsRow}>
                            <View style={[styles.tag, user.isPro ? styles.tagPro : styles.tagFree]}>
                                <Text style={[styles.tagText, user.isPro ? { color: '#60A5FA' } : { color: '#94A3B8' }]}>
                                    {user.isPro ? 'MEMBRO PRO' : 'CONTA GRÁTIS'}
                                </Text>
                            </View>
                            <Text style={styles.userEmail}>{user.email}</Text>
                        </View>
                    </View>
                </View>

                {/* Level Progress */}
                <View style={styles.levelContainer}>
                    <View style={styles.levelHeader}>
                        <View>
                            <Text style={styles.levelLabel}>NÍVEL ATUAL</Text>
                            <View style={styles.levelValueRow}>
                                <Crown size={14} color="#FBBF24" />
                                <Text style={styles.levelValue}>Lvl {user.level}</Text>
                            </View>
                        </View>
                        <Text style={styles.xpText}>{user.xp} / {user.nextLevelXp} XP</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${(user.xp / user.nextLevelXp) * 100}%` }]} />
                    </View>
                </View>
            </View>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: 'rgba(96, 165, 250, 0.1)' }]}>
                        <MapPin size={20} color="#60A5FA" />
                    </View>
                    <Text style={styles.statValue}>12.4k</Text>
                    <Text style={styles.statLabel}>KM TOTAL</Text>
                </View>
                <View style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: 'rgba(129, 140, 248, 0.1)' }]}>
                        <Award size={20} color="#818CF8" />
                    </View>
                    <Text style={styles.statValue}>842</Text>
                    <Text style={styles.statLabel}>VIAGENS</Text>
                </View>
                <View style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: 'rgba(52, 211, 153, 0.1)' }]}>
                        <Zap size={20} color="#34D399" />
                    </View>
                    <Text style={styles.statValue}>100%</Text>
                    <Text style={styles.statLabel}>ACEITE</Text>
                </View>
            </View>

            {/* Subscription Card */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>MINHA ASSINATURA</Text>
                <View style={[styles.subCard, user.isPro && { borderColor: 'rgba(59, 130, 246, 0.5)', backgroundColor: 'rgba(30, 58, 138, 0.2)' }]}>
                    <View style={styles.subHeader}>
                        <View>
                            <View style={styles.subTitleRow}>
                                <Shield size={14} color={user.isPro ? '#34D399' : '#60A5FA'} />
                                <Text style={[styles.subType, user.isPro ? { color: '#6EE7B7' } : { color: '#93C5FD' }]}>
                                    {user.isPro ? 'MEMBRO ATIVO' : 'GFC PRO'}
                                </Text>
                            </View>
                            <Text style={styles.subName}>{user.isPro ? 'Plano GFC PRO' : 'Plano Mensal'}</Text>
                        </View>
                        <View style={[styles.statusBadge, user.isPro ? { backgroundColor: 'rgba(16, 185, 129, 0.2)' } : { backgroundColor: '#1E293B' }]}>
                            <Text style={[styles.statusText, user.isPro ? { color: '#34D399' } : { color: '#94A3B8' }]}>
                                {user.isPro ? 'ATIVO' : 'INATIVO'}
                            </Text>
                        </View>
                    </View>

                    {!user.isPro && (
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 16 }}>
                            <Text style={styles.price}>R$ 12,99</Text>
                            <Text style={styles.period}>/mês</Text>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[styles.subBtn, user.isPro ? styles.subBtnActive : styles.subBtnInactive]}
                        onPress={user.isPro ? undefined : handleUpgrade}
                    >
                        {user.isPro ? <Check size={18} color="#94A3B8" /> : <Zap size={18} color="#fff" fill="#fff" />}
                        <Text style={[styles.subBtnText, user.isPro && { color: '#94A3B8' }]}>
                            {user.isPro ? 'Você já é Premium' : 'Assinar Agora'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Logout */}
            <TouchableOpacity style={styles.logoutBtn}>
                <LogOut size={18} color="#F43F5E" />
                <Text style={styles.logoutText}>Sair da Conta</Text>
            </TouchableOpacity>

            <EditProfileModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                currentName={user.name}
                currentAvatar={user.avatarId}
                onSave={handleUpdateProfile}
            />
        </ScrollView>
    );
};

// Simple Edit Modal Component
const EditProfileModal = ({ isOpen, onClose, currentName, currentAvatar, onSave }: any) => {
    const [name, setName] = useState(currentName);
    const [selected, setSelected] = useState(currentAvatar);

    if (!isOpen) return null;

    return (
        <Modal visible={isOpen} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Editar Perfil</Text>
                        <TouchableOpacity onPress={onClose}>
                            <X size={24} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.label}>SEU NOME</Text>
                    <TextInput
                        style={styles.input}
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.label}>AVATAR</Text>
                    <View style={styles.avatarGrid}>
                        {AVATARS.map(a => (
                            <TouchableOpacity
                                key={a.id}
                                style={[styles.avatarOption, selected === a.id && styles.avatarSelected]}
                                onPress={() => setSelected(a.id)}
                            >
                                <View style={styles.avatarPlaceholder}>
                                    <User size={20} color={selected === a.id ? '#3B82F6' : '#64748B'} />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity
                        style={styles.saveBtn}
                        onPress={() => onSave(name, selected)}
                    >
                        <Text style={styles.saveBtnText}>Salvar Alterações</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#020617' },
    scroll: { paddingBottom: 40 },
    header: { padding: 20, backgroundColor: '#0F172A', borderBottomWidth: 1, borderBottomColor: '#1E293B' },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    iconBtn: { padding: 8, backgroundColor: '#1E293B', borderRadius: 20 },
    profileRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
    avatarContainer: { position: 'relative' },
    avatarWrapper: { width: 80, height: 80, borderRadius: 20, backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#334155' },
    editBadge: { position: 'absolute', bottom: -5, right: -5, backgroundColor: '#2563EB', padding: 4, borderRadius: 10, borderWidth: 2, borderColor: '#0F172A' },
    infoCol: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    userName: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 1 },
    tagPro: { backgroundColor: 'rgba(59, 130, 246, 0.1)', borderColor: 'rgba(59, 130, 246, 0.3)' },
    tagFree: { backgroundColor: '#1E293B', borderColor: '#334155' },
    tagText: { fontSize: 10, fontWeight: 'bold' },
    userEmail: { color: '#64748B', fontSize: 12 },
    levelContainer: { marginTop: 24 },
    levelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 },
    levelLabel: { color: '#94A3B8', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 },
    levelValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    levelValue: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    xpText: { color: '#64748B', fontSize: 12 },
    progressBarBg: { height: 8, backgroundColor: '#1E293B', borderRadius: 4, overflow: 'hidden' },
    progressBarFill: { height: '100%', backgroundColor: '#F59E0B' },
    statsGrid: { flexDirection: 'row', gap: 12, padding: 20 },
    statCard: { flex: 1, backgroundColor: '#0F172A', padding: 16, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: '#1E293B' },
    statIcon: { padding: 8, borderRadius: 20, marginBottom: 8 },
    statValue: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    statLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold', marginTop: 4 },
    section: { padding: 20 },
    sectionTitle: { color: '#64748B', fontSize: 10, fontWeight: 'bold', letterSpacing: 1, marginBottom: 12 },
    subCard: { backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#1E293B', borderRadius: 16, padding: 20 },
    subHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
    subTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    subType: { fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
    subName: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
    statusText: { fontSize: 10, fontWeight: 'bold' },
    price: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    period: { color: '#64748B', fontSize: 12 },
    subBtn: { width: '100%', paddingVertical: 14, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
    subBtnActive: { backgroundColor: '#1E293B' },
    subBtnInactive: { backgroundColor: '#2563EB' },
    subBtnText: { color: '#fff', fontWeight: 'bold' },
    logoutBtn: { margin: 20, padding: 16, backgroundColor: 'rgba(244, 63, 94, 0.1)', borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
    logoutText: { color: '#F43F5E', fontWeight: 'bold' },
    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
    modalContent: { backgroundColor: '#0F172A', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#334155' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    modalTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    label: { color: '#64748B', fontSize: 10, fontWeight: 'bold', marginBottom: 8, marginTop: 12 },
    input: { backgroundColor: '#020617', color: '#fff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#334155' },
    avatarGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
    avatarOption: { width: 60, height: 60, borderRadius: 12, borderWidth: 2, borderColor: '#334155', alignItems: 'center', justifyContent: 'center', backgroundColor: '#020617' },
    avatarSelected: { borderColor: '#3B82F6' },
    avatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
    saveBtn: { backgroundColor: '#2563EB', padding: 16, borderRadius: 12, marginTop: 24, alignItems: 'center' },
    saveBtnText: { color: '#fff', fontWeight: 'bold' }
});
